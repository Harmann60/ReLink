import { useLayoutEffect, useRef, type ComponentProps } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Scan } from 'lucide-react'
import { MapView, code } from './MapView'
import { hospitalRoute } from './engine'
import base from './pune.svg?raw'
import geometry from './corridors.json'

import hpGeometry from './kalpa.json'
import hpBase from './kalpa.svg?raw'
import { workVehicle } from './Vehicle'
type Props = ComponentProps<typeof MapView>

export function addBackdrop(map: L.Map, hp: boolean) {
  map.attributionControl.setPrefix(false)
  const extent = hp
    ? L.latLngBounds([31.495, 78.192], [31.583, 78.332])
    : L.latLngBounds([18.4796090558, 73.7841796875], [18.5629474429, 73.916015625])
  const background = new DOMParser().parseFromString(
    hp ? hpBase : base,
    'image/svg+xml',
  ).documentElement
  L.svgOverlay(background as unknown as SVGSVGElement, extent, {
    pane: 'tilePane',
    attribution: hp
      ? '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a>'
      : '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://openmaptiles.org">OpenMapTiles</a> · OSRM',
  }).addTo(map)
  map.setMaxBounds(extent)
}

// Give map features the same controls as the keyboard-accessible diagram.
function activate(layer: L.Path, name: string, select: () => void) {
  layer.on('click', select)
  const path = layer.getElement()!
  path.setAttribute('tabindex', '0')
  path.setAttribute('role', 'button')
  path.setAttribute('aria-label', name)
  path.addEventListener('keydown', (e) => {
    if (e instanceof KeyboardEvent && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      e.stopPropagation()
      select()
    }
  })
  return path
}

export function StreetMap(props: Props) {
  const { n, snap, cfg, hot, origin, jobs, hour } = props
  const hp = n.id === 'kalpa'
  const routes = (hp ? hpGeometry : geometry) as L.LatLngTuple[][]
  const el = useRef<HTMLDivElement>(null)
  const fit = useRef(() => {})
  const current = useRef(props)
  const roads = useRef<
    { line: L.Polyline; hit: L.Polyline; vehicle: ReturnType<typeof workVehicle> }[]
  >([])
  const mapRef = useRef<L.Map | null>(null)
  const sites = useRef<L.CircleMarker[]>([])
  const trace = useRef<L.Polyline[]>([])
  useLayoutEffect(() => {
    current.current = props
  })
  useLayoutEffect(() => {
    const map = L.map(el.current!, {
      zoomSnap: 0.1,
      scrollWheelZoom: false,
      minZoom: 11,
      maxZoom: 16,
      zoomAnimation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    })
    mapRef.current = map
    const bounds = L.latLngBounds(routes.flat())
    fit.current = () => map.fitBounds(bounds, { padding: [45, 41], animate: false })
    fit.current()
    const observer = new ResizeObserver(() => {
      map.invalidateSize()
      fit.current()
    })
    observer.observe(el.current!)
    addBackdrop(map, hp)
    const points: L.LatLngTuple[] = []
    roads.current = n.roads.map((r, i) => {
      const coords = routes[i]
      points[r.a] = coords[0]
      points[r.b] = coords[coords.length - 1]
      L.polyline(coords, { weight: 9, color: 'white', interactive: false, opacity: 0.96 }).addTo(
        map,
      )
      const line = L.polyline(coords, { interactive: false }).addTo(map)
      const hit = L.polyline(coords, { weight: 18, opacity: 0, bubblingMouseEvents: false }).addTo(
        map,
      )
      hit.bindTooltip(code(i) + ' · ' + r.name, { sticky: true })
      hit
        .on('mouseover', () => current.current.setHot(i))
        .on('mouseout', () => current.current.setHot(-1))
      const path = activate(hit, r.name, () => current.current.toggle(i))
      path.addEventListener('focus', () => current.current.setHot(i))
      path.addEventListener('blur', () => current.current.setHot(-1))
      return { line, hit, vehicle: workVehicle(map, coords, n.preset === 'snow') }
    })
    trace.current = [
      L.polyline([], { color: '#fff', weight: 10, interactive: false }).addTo(map),
      L.polyline([], { color: '#3156ce', weight: 6, interactive: false }).addTo(map),
      L.polyline([], {
        color: '#fff',
        weight: 3,
        dashArray: '1 15',
        interactive: false,
        className: 'flow',
      }).addTo(map),
    ]
    sites.current = points.map((pt, i) => {
      const marker = L.circleMarker(pt, {
        radius: i ? 7 : 13,
        weight: 3,
        color: 'white',
        fillOpacity: 1,
        bubblingMouseEvents: false,
      }).addTo(map)
      marker.bindTooltip(i ? n.nodes[i].name : '✚ Hospital', {
        permanent: true,
        interactive: true,
        direction:
          hp && i === 7 ? 'right' : (hp ? [0, 4, 3].includes(i) : i === 5) ? 'bottom' : 'top',
        offset: hp && i === 7 ? [5, 0] : [0, (hp ? [0, 4, 3].includes(i) : i === 5) ? 7 : -7],
        className: i ? 'district' : 'district hospital',
      })
      if (!i) marker.bindPopup('<b>' + n.nodes[0].name + '</b><br>Drill approach · Hospital entrance unverified')
      const pick = () => {
        const { select, origin } = current.current
        if (i) select(i === origin ? 0 : i)
        else marker.openPopup()
      }
      activate(marker, i ? 'Trace route from ' + n.nodes[i].name : 'Hospital details', pick)
      marker
        .getTooltip()!
        .getElement()!
        .addEventListener('click', (e) => {
          e.stopPropagation()
          pick()
        })
      return marker
    })
    return () => {
      observer.disconnect()
      roads.current.forEach((r) => r.vehicle.clear())
      map.remove()
    }
  }, [n])
  useLayoutEffect(() => {
    roads.current.forEach(({ line, hit }, i) => {
      const blocked = snap.mask & (1 << i)
      line.setStyle({
        weight: hot === i ? 9 : 5,
        opacity: 1,
        color: blocked ? '#db4939' : cfg.mask & (1 << i) ? '#00876f' : '#526777',
        dashArray: blocked ? '8 8' : undefined,
      })
      hit.getElement()!.setAttribute('aria-pressed', String(!!(cfg.mask & (1 << i))))
    })
  }, [n, snap, cfg, hot])
  useLayoutEffect(() => {
    roads.current.forEach(({ vehicle }, i) => {
      const job = jobs.find((j) => !j.driving && j.road === i && j.start <= hour && j.end > hour)
      if (!job) vehicle.clear()
      else
        vehicle.move(
          (hour - job.start) / (job.end - job.start),
          job.crew,
          props.playing,
          props.speed,
          job.reverse,
        )
    })
  }, [jobs, hour, n, props.playing, props.speed])
  useLayoutEffect(() => {
    const map = mapRef.current
    if (!map) return
    const trips = jobs.filter(j => j.driving && j.start <= hour && j.end > hour).map(j => {
      const marker = workVehicle(map, routes[j.road], n.preset === 'snow')
      marker.move((hour - j.start) / (j.end - j.start), j.crew, false, 1, j.reverse, true)
      return marker
    })
    return () => trips.forEach(marker => marker.clear())
  }, [jobs, hour, routes, n.preset])
  useLayoutEffect(() => {
    const path = hospitalRoute(n, snap.mask, origin)
    const coords =
      path?.roads.flatMap((i, j) =>
        n.roads[i].a === path.nodes[j] ? routes[i] : routes[i].slice().reverse(),
      ) ?? []
    trace.current.forEach((line) => line.setLatLngs(coords))
    sites.current.forEach((site, i) => {
      const time = n.times[snap.mask]![i]
      const selected = i !== 0 && i === origin
      site.setStyle({
        color: selected ? '#3156ce' : '#fff',
        weight: selected ? 4 : 3,
        fillColor: !i
          ? '#057366'
          : time < 0
            ? '#dc493e'
            : time > n.times[0]![i]
              ? '#e49a18'
              : '#057366',
      })
      site.setRadius(!i ? 12 : selected ? 9 : 7)
      if (i) site.getElement()!.setAttribute('aria-pressed', String(selected))
      site.getTooltip()?.getElement()?.classList.toggle('tracing', selected)
    })
  }, [n, snap, origin])
  return (
    <div className="geo" data-lenis-prevent-touch="">
      <div ref={el} className="street" aria-label={hp ? 'Kinnaur street map' : 'Pune street map'} />
      <button className="fit" title="Fit network" onClick={() => fit.current()}>
        <Scan />
      </button>
    </div>
  )
}
