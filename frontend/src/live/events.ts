import type { Network } from '../engine'
import type { Drill } from './dispatch'

export const rainSource = 'https://www.punekarnews.in/pune-district-sees-heavy-rains-safety-measures-and-restrictions-imposed/'
export const snowSource = 'https://hpsdma.nic.in/WriteReadData/LINKS/50fbabae-e622-420e-9758-e7336dedc9f8.pdf#page=12'
export const floods = [
  {
    when: '24 Jul 2024', title: 'Access restricted',
    observed: 'Baba Bhide Bridge and riverside roads closed after releases from Khadakwasla.',
    source: 'https://timesofindia.indiatimes.com/city/pune/khadakwasla-dam-reaches-full-capacity-water-released-into-mutha-river/amp_articleshow/112000639.cms',
    roads: [4], slowdown: 0,
  },
  {
    when: '25 Jul · 06:00 IST', title: 'Discharge increases',
    observed: 'A reported 35,574 cubic feet per second flowed from Khadakwasla into the Mutha.',
    source: rainSource, roads: [4, 2], slowdown: 0,
  },
  {
    when: '25 Jul · 07:30 IST', title: 'Shivajinagar rainfall',
    observed: 'The reported rainfall total for Shivajinagar reached 114 mm. Restrictions included the Deccan area.',
    source: rainSource, roads: [4, 2, 0], slowdown: 25,
  },
]
export const weather = {
  kalpa: { label: 'Kalpa · 13–14 Jan 2019', amount: 8, unit: 'cm snow', source: snowSource },
  pune: { label: 'Shivajinagar · 25 Jul 2024', amount: 114, unit: 'mm rain', source: rainSource },
}
// An explicit classroom assumption. A user may substitute a different reading
// or choose no penalty. Do not infer closure probability from precipitation.
export function penalty(amount: number, reference: number, percent: number) {
  return Math.min(200, Math.round(amount / reference * percent))
}

export const causes = ['Snow', 'Floodwater', 'Debris', 'Landslide', 'Other obstruction']
export type Report = { network: string; road: number; cause: string; time: string }
export const reportKey = (n: Network) => 'relink:local-reports:v1:' + n.id
export function parseReport(n: Network, raw: unknown): Report {
  const { network, road, cause, time } = (raw ?? {}) as Report
  if (network !== n.id || !Number.isInteger(road) || !n.roads[road] || !causes.includes(cause) ||
      typeof time !== 'string' || !Number.isFinite(Date.parse(time)) || new Date(time).toISOString() !== time)
    throw Error('Invalid report or wrong study area')
  return { network, road, cause, time }
}
export function readReports(n: Network): Report[] {
  try {
    return JSON.parse(localStorage.getItem(reportKey(n)) ?? '[]').slice(0, 40)
      .map((item: unknown) => parseReport(n, item))
  } catch { return [] }
}
export function setArea(s: Drill, area: Drill['area'], initialMask: number): Drill {
  if (!area.roads.length) throw Error('Increase the radius to include another site')
  const mask = area.roads.reduce((m, i) => m | (initialMask & (1 << i)), 0)
  const hospitals = s.hospitals.filter(h => area.sites.includes(h))
  return { ...s, at: 0, mask, area, hospitals: hospitals.length ? hospitals : [area.sites[0]],
    committed: [], loss: 0, spent: 0, used: 0, slowdown: 0,
    log: [{ at: 0, text: 'Generated network · ' + area.name }] }
}
