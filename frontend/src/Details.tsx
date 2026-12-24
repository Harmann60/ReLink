import { useState, useEffect, useRef, type ReactNode } from 'react'
import { X, Check, Minus, Plus } from 'lucide-react'
import { closed, initial, type Config, type Network, type Plan } from './engine'
import { code, number } from './MapView'

export function Dialog({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      data-lenis-prevent=""
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dlg">
        <div className="row title">
          <h2 id="dialog-title">{title}</h2>
          <button title="Close" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Editor({
  n,
  config,
  apply,
}: {
  n: Network
  config: Config
  apply: (config: Config) => void
}) {
  const [d, set] = useState(config)
  const count = closed(n, d.mask).length
  function change(i: number, add: number) {
    set({ ...d, hours: d.hours.map((v, j) => (i === j ? v + add : v)) })
  }
  return (
    <>
      <div className="dlg-content">
        <p>Check roads to close them at hour zero. Set the repair duration for each closure.</p>
        <div className="row caption">
          <span>
            {count} of {n.limit} closures selected
          </span>
          <button onClick={() => set({ ...d, mask: 0 })}>Clear all</button>
        </div>
        {n.roads.map((r, i) => {
          const on = !!(d.mask & (1 << i))
          return (
            <div className="row road-row" key={i}>
              <label>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={!on && count >= n.limit}
                  onChange={() => set({ ...d, mask: d.mask ^ (1 << i) })}
                />
                <span>
                  {r.name}
                  <small>
                    {n.nodes[r.a].name} – {n.nodes[r.b].name}
                  </small>
                </span>
              </label>
              <div className="step">
                <button
                  title={'Decrease time on ' + r.name}
                  disabled={!on || d.hours[i] <= 1}
                  onClick={() => change(i, -1)}
                >
                  <Minus size={14} />
                </button>
                <b>{d.hours[i]} h</b>
                <button
                  title={'Increase time on ' + r.name}
                  disabled={!on || d.hours[i] >= 24}
                  onClick={() => change(i, 1)}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          )
        })}
      </div>
      <div className="row dlg-actions">
        <button className="text" onClick={() => set(initial(n))}>
          Restore defaults
        </button>
        <button className="primary" onClick={() => apply(d)}>
          <Check size={16} /> Apply changes
        </button>
      </div>
    </>
  )
}

export function Method() {
  return (
    <div className="dlg-content prose">
      <p>
        ReLink compares schedules for restoring access to one hospital. Pune Central shows ten
        routes from OpenStreetMap via OSRM. Kinnaur shows seven corridors from OpenStreetMap in
        Himachal Pradesh. Each route acts as one two-way link. Crossings and shared streets do not
        create additional connections. The hospital point, populations, closures and travel and
        repair times are simulated. Other networks are fictional. This is a classroom model for
        research, unsuitable for emergency use.
      </p>
      <h3>Follow a community</h3>
      <p>
        Select a location or choose Trace route. Blue shows a shortest available route. On either
        street map, a truck shows how much of a repair is complete. Its position is illustrative.
        Road access changes only after the entire repair. Click a road to change the starting
        closures and reset the clock.
      </p>
      <h3>Test your own priorities</h3>
      <p>
        Choose Build my plan and reorder the roads. Use my plan adds your schedule to the comparison
        and CSV. Editing closures keeps your remaining priorities and adds newly blocked roads at
        the end. Reset or change the scenario to clear your plan.
      </p>
      <h3>Try the proposal example</h3>
      <p>
        Select <b>Two roads</b> with one crew. Road X takes four hours and serves 3,000 residents.
        Road Y takes two and serves 500. Both schedules finish at hour six.
      </p>
      <div className="calc">
        Y first · 500 × 2 + 3,000 × 6 = <b>19,000</b>
        <br />X first · 3,000 × 4 + 500 × 6 = <b>15,000</b>
      </div>
      <h3>What the numbers mean</h3>
      <p>
        <b>Isolation</b> counts people without a route multiplied by hours until a route returns.
        One hundred people isolated for two hours incur 200 person-hours.
      </p>
      <p>
        <b>Detour burden</b> applies to people with a slower route. It sums extra hospital travel
        minutes × residents × hours in each state. This measures exposure to longer journeys,
        without assuming actual trips.
      </p>
      <h3>Three scheduling rules</h3>
      <p>
        <b>ReLink</b> evaluates every repair order for up to seven closures. It minimizes isolation,
        then detour burden, then the last repair time. On a tie, it keeps the shortest-first
        schedule if that is optimal.
      </p>
      <p>
        <b>Shortest first</b> ranks repairs by duration. <b>Largest first</b> ranks each road by the
        residents it would reconnect alone at hour zero, breaking ties by shorter repairs.
      </p>
      <h3>Compare crew counts</h3>
      <p>
        Experiments runs all three crew counts locally with your current closures and repair
        estimates. Longest wait ends when every populated community has a hospital route, even if
        some still face detours. Benchmarks uses a separate fixed set of simulated cases.
      </p>
      <h3>Model assumptions</h3>
      <p>
        Roads run both ways. All crews can reach all sites immediately, work independently and start
        the next job as soon as available. Repairs cannot be interrupted. Multiple jobs finishing
        together count as a single restoration event. A repair can reconnect nobody until a second
        link opens.
      </p>
      <p>
        NetworkX computes shortest paths for each allowed closure set. The browser uses those
        results to compare schedules locally. There is no live traffic feed, actual terrain model,
        dispatch or fairness constraint.
      </p>
    </div>
  )
}

const colors = ['#05796e', '#dc7330', '#6778b1', '#a14694']
export function Compare({ plans, n }: { plans: Plan[]; n: Network }) {
  const maxTime = Math.max(...plans.map((p) => p.finish), 1)
  const [field, choose] = useState<'detour' | 'isolated'>(
    plans[0].timeline[0].isolated ? 'isolated' : 'detour',
  )
  const maxPeople = Math.max(...plans.flatMap((p) => p.timeline.map((t) => t[field])), 1)
  const x = (v: number) => 69 + (v * 488) / maxTime
  const y = (v: number) => 187 - (v * 162) / maxPeople
  return (
    <div className="dlg-content compare">
      <p>
        All strategies use the same closures, crew count and repair times. Lower values are better.
      </p>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Strategy</th>
              <th>
                Isolation
                <br />
                (person-hours)
              </th>
              <th>Detour burden¹</th>
              <th>All repairs</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((p, i) => (
              <tr key={i}>
                <td>
                  <i style={{ background: colors[i] }} />
                  {p.strategy}
                </td>
                <td>{number(p.isolation)}</td>
                <td>{number(p.delay)}</td>
                <td>{p.finish} h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>¹ Extra hospital travel minutes × residents × hours of exposure.</small>
      <div className="tabs chart-toggle">
        {(['isolated', 'detour'] as const).map((v) => (
          <button key={v} aria-pressed={field === v} onClick={() => choose(v)}>
            {v === 'isolated' ? 'People isolated' : 'People on detours'}
          </button>
        ))}
      </div>
      {plans.every((p) => p.timeline.every((s) => !s[field])) ? (
        <p>
          {field === 'isolated'
            ? 'Everyone has a route throughout.'
            : 'No residents use a detour during this simulation.'}
        </p>
      ) : (
        <svg viewBox="0 0 580 225" aria-label="Residents affected at each hour">
          {[0, 0.25, 0.5, 0.75, 1].map((r) => (
            <g key={r}>
              <text x="58" y={y(maxPeople * r) + 4} textAnchor="end">
                {number(Math.round(maxPeople * r))}
              </text>
              <path d={'M69 ' + y(maxPeople * r) + ' H560'} stroke="#e2e8e9" />
              <text x={x(maxTime * r)} y="213" textAnchor="middle">
                {maxTime * r}h
              </text>
            </g>
          ))}
          {plans.map((p, i) => (
            <path
              key={i}
              stroke={colors[i]}
              fill="none"
              strokeWidth={4 - i * 0.7}
              strokeDasharray={['', '9 6', '3 7', '12 4 2 4'][i]}
              d={
                'M69 ' +
                y(p.timeline[0][field]) +
                ' ' +
                p.timeline.map((t) => 'H' + x(t.at) + 'V' + y(t[field])).join(' ') +
                ' H557'
              }
            />
          ))}
        </svg>
      )}
      <h3>Repair orders</h3>
      {plans.map((p) => (
        <div className="order" key={p.strategy}>
          <b>{p.strategy}</b>
          {p.jobs.map((j) => n.roads[j.road].name).join(' → ') || 'No repairs required'}
        </div>
      ))}
      <small>
        The order shows dispatch priority. With multiple crews, repairs can overlap. Identical chart
        lines overlap too.
      </small>
    </div>
  )
}

export function createCsv(n: Network, cfg: Config, plans: Plan[]) {
  const rows: (string | number)[][] = [
    [
      'ReLink sample simulation',
      n.name,
      n.event,
      n.id === 'kalpa'
        ? 'Simulated data · © OpenStreetMap contributors (ODbL)'
        : n.id === 'pune'
          ? 'Simulated data · Routes © OpenStreetMap contributors via OSRM (ODbL)'
          : 'Fictional data for classroom use',
    ],
    ['Crews', cfg.crews],
    [],
    [
      'Strategy',
      'Isolation (person-hours)',
      'Detours (person-minutes x hours)',
      'Baseline access restored (h)',
      'Repairs complete (h)',
    ],
    ...plans.map((p) => [p.strategy, p.isolation, p.delay, p.access, p.finish]),
    [],
    ['Strategy', 'Crew', 'Road ID', 'Road', 'Start (h)', 'End (h)'],
    ...plans.flatMap((p) =>
      p.jobs.map((j) => [
        p.strategy,
        j.crew + 1,
        code(j.road),
        n.roads[j.road].name,
        j.start,
        j.end,
      ]),
    ),
    [],
    [
      'Strategy',
      'Hour',
      'Roads opened',
      'People isolated',
      'People with detours',
      'People reconnected',
      'Communities reconnected',
    ],
    ...plans.flatMap((p) =>
      p.timeline.map((s) => [
        p.strategy,
        s.at,
        s.reopened.map(code).join(' | '),
        s.isolated,
        s.detour,
        s.restored,
        s.people.join(' | '),
      ]),
    ),
    [],
    [
      'Location',
      'Population',
      'Usual minutes to hospital',
      'Initial minutes to hospital (-1 means isolated)',
    ],
    ...n.nodes.map((v, i) => [v.name, v.population, n.times[0]![i], n.times[cfg.mask]![i]]),
  ]
  rows.push(
    [],
    ['Strategy', 'Community', 'First access (h)', 'Usual travel time restored (h)', 'Population'],
  )
  for (const plan of plans) {
    n.nodes.slice(1).forEach((v, i) => {
      const first = plan.timeline.find((s) => n.times[s.mask]![i + 1] >= 0)!
      const usual = plan.timeline.find((s) => n.times[s.mask]![i + 1] === n.times[0]![i + 1])!
      rows.push([plan.strategy, v.name, first.at, usual.at, v.population])
    })
  }
  return encodeCsv(rows)
}

export function encodeCsv(rows: (string | number)[][]) {
  return rows
    .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
    .join('\r\n')
}

export function download(n: Network, cfg: Config, plans: Plan[]) {
  saveCsv(createCsv(n, cfg, plans), 'ReLink-' + n.name.replaceAll(' ', '-') + '.csv')
}

export function saveCsv(csv: string, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
