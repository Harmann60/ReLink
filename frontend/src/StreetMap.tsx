import { useLayoutEffect, useRef, type ComponentProps } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Scan } from 'lucide-react'
import { MapView, number, code } from './MapView'
import base from './pune.svg?raw'
import geometry from './corridors.json'

const routes = geometry as L.LatLngTuple[][]
const bounds = L.latLngBounds(routes.flat())
type Props = ComponentProps<typeof MapView>

export function StreetMap(props: Props) {
  const { n, snap, cfg, hot } = props
  const el = useRef<HTMLDivElement>(null)
  const fit = useRef(() => {})
  const current = useRef(props)
  const roads = useRef<L.Polyline[]>([])
  const sites = useRef<L.CircleMarker[]>([])

  useLayoutEffect(() => {
    const map = L.map(el.current!, {
      zoomSnap: 0.1,
      scrollWheelZoom: false,
      minZoom: 12,
      maxZoom: 16,
      zoomAnimation: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    })
    fit.current = () => map.fitBounds(bounds, { padding: [44, 40], animate: false })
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
      const line = routes[i]
      points[r.a] = line[0]
      points[r.b] = line[line.length - 1]
      L.polyline(line, { weight: 9, color: 'white', interactive: false, opacity: 0.96 }).addTo(map)
      const road = L.polyline(line, { interactive: false }).addTo(map)
      const hit = L.polyline(line, { weight: 17, opacity: 0, bubblingMouseEvents: false }).addTo(
        map,
      )
      hit.bindTooltip(code(i) + ' · ' + r.name, { sticky: true })
      hit
        .on('click', () => current.current.toggle(i))
        .on('mouseover', () => current.current.setHot(i))
        .on('mouseout', () => current.current.setHot(-1))
      const path = hit.getElement()!
      path.setAttribute('tabindex', '0')
      path.setAttribute('role', 'button')
      path.setAttribute('aria-label', r.name)
      path.addEventListener('keydown', (e) => {
        if (e instanceof KeyboardEvent && ['Enter', ' '].includes(e.key)) {
          e.preventDefault()
          current.current.toggle(i)
        }
      })
      path.addEventListener('focus', () => current.current.setHot(i))
      path.addEventListener('blur', () => current.current.setHot(-1))
      return road
    })
    sites.current = points.map((pt, i) => {
      const marker = L.circleMarker(pt, {
        radius: i ? 7 : 13,
        weight: 3,
        color: 'white',
        fillOpacity: 1,
      }).addTo(map)
      marker.bindTooltip(i ? n.nodes[i].name : '✚ Hospital', {
        permanent: true,
        direction: i === 5 ? 'bottom' : 'top',
        offset: [0, i === 5 ? 7 : -7],
        className: i ? 'district' : 'district hospital',
      })
      marker.bindPopup(() => {
        const { n, snap } = current.current
        const time = n.times[snap.mask]![i]
        return (
          '<b>' +
          n.nodes[i].name +
          '</b><br>' +
          (i
            ? number(n.nodes[i].population) +
              ' simulated residents<br>' +
              (time < 0 ? 'Isolated' : time + ' min to hospital')
            : 'Simulated hospital access point')
        )
      })
      return marker
    })
    return () => {
      observer.disconnect()
      map.remove()
    }
  }, [n])
  useLayoutEffect(() => {
    current.current = props
    roads.current.forEach((road, i) => {
      const blocked = snap.mask & (1 << i)
      road.setStyle({
        weight: hot === i ? 8 : 5,
        opacity: 1,
        color: blocked ? '#dc493e' : cfg.mask & (1 << i) ? '#00876f' : '#526777',
        dashArray: blocked ? '8 8' : undefined,
      })
    })
    sites.current.forEach((site, i) => {
      const time = n.times[snap.mask]![i]
      site.setStyle({
        fillColor: !i
          ? '#057366'
          : time < 0
            ? '#dc493e'
            : time > n.times[0]![i]
              ? '#e49a18'
              : '#057366',
      })
      if (site.isPopupOpen()) site.getPopup()?.update()
    })
  })
  return (
    <div className="geo" data-lenis-prevent-touch="">
      <div ref={el} className="street" aria-label="Pune street map" />
      <button className="fit" title="Fit network" onClick={() => fit.current()}>
        <Scan />
      </button>
    </div>
  )
}
