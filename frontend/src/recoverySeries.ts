import { stateAt, type Plan, type Strategy } from './engine'

export type Metric = 'isolated' | 'detour'
export type RecoveryPoint = { date: Date } & Partial<Record<Strategy, number>>

const HOUR_MS = 3_600_000

// The chart takes time coordinates. The simulation uses elapsed hours, never local dates.
export const elapsedHour = (date: Date) => date.getTime() / HOUR_MS

export function recoverySeries(plans: Plan[], metric: Metric): RecoveryPoint[] {
  // Repair estimates are whole hours. Keep the last state of shorter schedules visible
  // through the longest finish, and take all simultaneous completions together.
  const finish = Math.max(0, ...plans.map(plan => plan.finish))
  return Array.from({ length: finish + 1 }, (_, hour) => {
    const point: RecoveryPoint = { date: new Date(hour * HOUR_MS) }
    for (const plan of plans) point[plan.strategy] = stateAt(plan, hour)[metric]
    return point
  })
}

export function replayHour(plan: Plan, hour: number) {
  return Math.max(0, Math.min(plan.finish, hour))
}

// Earliest hour of maximum spread between the visible strategies. No gap for tied curves.
export function biggestGap(data: RecoveryPoint[], plans: Plan[]) {
  let hour: number | null = null
  let maximum = 0
  for (const point of data) {
    const values = plans.map(plan => point[plan.strategy]!)
    const difference = Math.max(...values) - Math.min(...values)
    if (difference > maximum) {
      maximum = difference
      hour = elapsedHour(point.date)
    }
  }
  return hour
}
