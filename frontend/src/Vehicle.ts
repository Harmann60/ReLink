import L from 'leaflet'
import gsap from 'gsap'

// The truck represents completion along a work corridor, not GPS movement.
// Interpolate by distance rather than OSM point count, which varies by bend.
export function workVehicle(map: L.Map, coords: L.LatLngTuple[], snow = false) {
  const points = coords.map((p) => L.latLng(p))
  const lengths = [0]
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]))
  const truck = L.marker(points[0], {
    keyboard: false,
    interactive: false,
    icon: L.divIcon({
      className: snow ? 'truck plough' : 'truck',
      iconSize: [38, 30],
      html: snow ? `
        <svg viewBox="0 0 48 30" aria-hidden="true" stroke="#102d42" stroke-width="1.6" stroke-linejoin="round">
          <path d="M2 7h18v13H5zM21 4h10l5 9v8H21z" fill="#ff8b21"/>
          <path d="M24 7h6l3 6h-9z" fill="#d6f3ff"/>
          <path d="M4 19h33v4H4z" fill="#ffd36c"/>
          <circle cx="11" cy="23" r="4" fill="#172d3f"/>
          <circle cx="28" cy="23" r="4" fill="#172d3f"/>
          <path d="M34 22h7M40 14q0 9 6 12h-9q-3-6 0-12z" fill="#ed5427"/>
          <path d="M24 3V1h4v2" stroke="#df5909" fill="#ffcc33"/>
        </svg><span></span>` : '<svg viewBox="0 0 42 27" aria-hidden="true"><g stroke="#142f39" stroke-width="1.7" stroke-linejoin="round"><path fill="#ffbd46" d="M3 5h21v14H5Z"/><path d="M6 8h15M7 12h14" stroke="#b9671e"/><path d="M25 4h9l5 8v7H24Z" fill="#ffca59"/><path d="M28 7h5l3 5h-8Z" fill="#c9fbfb"/><path d="M2 18h38v3H2Z" fill="#fff"/><circle cx="10" cy="21" r="4" fill="#263747"/><circle cx="32" cy="21" r="4" fill="#263747"/></g><circle cx="10" cy="21" r="1.7" fill="white"/><circle cx="32" cy="21" r="1.7" fill="white"/></svg><span></span>',
    }),
  })
  const repaired = L.polyline([], { color: '#07816d', weight: 5, interactive: false })
  const state = { fraction: 0 }
  let backward = false
  function render() {
    const distance = lengths.at(-1)! * (backward ? 1 - state.fraction : state.fraction)
    let i = 1
    while (i < points.length - 1 && lengths[i] < distance) i++
    const a = points[i - 1],
      b = points[i]
    const f = (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)
    const point = L.latLng(a.lat + (b.lat - a.lat) * f, a.lng + (b.lng - a.lng) * f)
    truck.setLatLng(point)
    repaired.setLatLngs(backward ? [point, ...points.slice(i)] : [...points.slice(0, i), point])
    const el = truck.getElement()
    if (el) el.querySelector('svg')!.style.transform = (b.lng < a.lng) !== backward ? 'scaleX(-1)' : ''
  }
  let previous = -1
  function clear() {
    gsap.killTweensOf(state)
    truck.remove()
    repaired.remove()
    previous = -1
  }
  return {
    clear,
    move(progress: number, crew: number, animate: boolean, speed: number, reverse = false, transit = false) {
      backward = reverse
      if (!map.hasLayer(truck)) {
        truck.addTo(map)
        if (!transit) repaired.addTo(map)
      }
      const label = truck.getElement()!.querySelector('span')!
      label.textContent = 'C' + (crew + 1) + (transit ? ' →' : '')
      const fraction = progress
      gsap.killTweensOf(state)
      if (
        animate &&
        previous >= 0 &&
        progress > previous &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        gsap.to(state, { fraction, duration: 0.25 / speed, ease: 'none', onUpdate: render })
      } else {
        state.fraction = fraction
        render()
      }
      previous = progress
    },
  }
}
