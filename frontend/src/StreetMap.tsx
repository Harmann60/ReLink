import { useLayoutEffect, useRef, type ComponentProps } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Scan } from 'lucide-react'
import { MapView, code } from './MapView'
import { hospitalRoute } from './engine'
import base from './pune.svg?raw'
import geometry from './corridors.json'

const routes = geometry as L.LatLngTuple[][]
const bounds = L.latLngBounds(routes.flat())
type Props = ComponentProps<typeof MapView>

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
  const el = useRef<HTMLDivElement>(null)
  const fit = useRef(() => {})
  const current = useRef(props)
  const roads = useRef<{ line: L.Polyline; hit: L.Polyline; badge: L.Marker }[]>([])
  const sites = useRef<L.CircleMarker[]>([])
  const trace = useRef<L.Polyline[]>([])
  const mapRef = useRef<L.Map | null>(null)
  useLayoutEffect(() => {
    current.current = props
  })
  useLayoutEffect(() => {
    const map = L.map(el.current!, {
      zoomSnap: 0.1,
      scrollWheelZoom: false,
      minZoom: 12,
      maxZoom: 16,
      zoomAnimation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    })
    mapRef.current = map
    fit.current = () => map.fitBounds(bounds, { padding: [45, 41], animate: false })
    fit.current()
    const observer = new ResizeObserver(() => {
      map.invalidateSize()
      fit.current()
    })
    observer.observe(el.current!)
    map.attributionControl.setPrefix(false)
    const extent = L.latLngBounds([18.4796090558, 73.7841796875], [18.5629474429, 73.916015625])
    const background = new DOMParser().parseFromString(base, 'image/svg+xml').documentElement
    L.svgOverlay(background as unknown as SVGSVGElement, extent, {
      pane: 'tilePane',
      attribution:
        '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://openmaptiles.org">OpenMapTiles</a> · OSRM',
    }).addTo(map)
    map.setMaxBounds(extent)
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
      // Place repair badges clear of the tightly spaced central junction labels.
      const position = [0.24, 0.73, 0.56, 0.44, 0.58, 0.63, 0.54, 0.35, 0.31, 0.51][i]
      const badge = L.marker(coords[Math.floor(coords.length * position)], {
        keyboard: false,
        interactive: false,
        icon: L.divIcon({ className: 'work-pin', iconSize: [30, 30], html: '<span></span>' }),
      })
      return { line, hit, badge }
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
        direction: i === 5 ? 'bottom' : 'top',
        offset: [0, i === 5 ? 7 : -7],
        className: i ? 'district' : 'district hospital',
      })
      if (!i) marker.bindPopup('<b>' + n.nodes[0].name + '</b><br>Simulated hospital access point')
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
      map.remove()
      mapRef.current = null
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
    const map = mapRef.current!
    roads.current.forEach(({ badge }, i) => {
      const job = jobs.find((j) => j.road === i && j.start <= hour && j.end > hour)
      if (!job) {
        badge.remove()
        return
      }
      if (!map.hasLayer(badge)) badge.addTo(map)
      const pin = badge.getElement()!
      pin.firstElementChild!.textContent = 'C' + (job.crew + 1)
      pin.style.setProperty('--progress', (100 * (hour - job.start)) / (job.end - job.start) + '%')
    })
  }, [jobs, hour, n])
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
      <div ref={el} className="street" aria-label="Pune street map" />
      <button className="fit" title="Fit network" onClick={() => fit.current()}>
        <Scan />
      </button>
    </div>
  )
}
