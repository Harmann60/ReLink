import {translate} from './locale'
import {useText as useCopy} from './locale'
import { villages } from './villages'
import { useState, useEffect, useRef, type ReactNode } from 'react'
import { X, Check, Minus, Plus } from 'lucide-react'
import { closed, initial, type Config, type Network, type Plan } from './engine'
import { code } from './MapView'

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
  const tx=useCopy()
  const [d, set] = useState(config)
  const count = closed(n, d.mask).length
  function change(i: number, add: number) {
    set({ ...d, hours: d.hours.map((v, j) => (i === j ? v + add : v)) })
  }
  return (
    <>
      <div className="dlg-content">
        <p>{n.preset === 'snow'
          ? 'Choose snowbound roads and estimate how many hours a crew needs to clear each one.'
          : 'Check roads to close them at hour zero. Set the repair duration for each closure.'}</p>
        <div className="row caption">
          <span>
            {count} {tx("of")} {n.limit} {tx("closures selected")}
          </span>
          <button onClick={() => set({ ...d, mask: 0 })}>{tx("Clear all")}</button>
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
          {tx("Restore defaults")}
        </button>
        <button className="primary" onClick={() => apply(d)}>
          <Check size={16} /> {tx("Apply changes")}
        </button>
      </div>
    </>
  )
}

export function Method() {
  const tx=useCopy()
  return (
    <div className="dlg-content prose">
      <p><a className="illustrated-guide" href={location.protocol === 'file:'
        ? 'https://relink-red.vercel.app/guide.html' : './guide.html'}
        target="_blank" rel="noreferrer">
        {tx("Open the illustrated guide")}{location.protocol === 'file:' ? ' online' : ''} ↗
      </a></p>
      <p>
        {tx("ReLink compares schedules for restoring access to one hospital. Pune Central shows ten routes from OpenStreetMap via OSRM. Kinnaur shows seven corridors from OpenStreetMap in Himachal Pradesh. Each route acts as one two-way link. Crossings and shared streets do not create additional connections. The hospital point, populations, closures and travel and repair times are simulated. Other networks are fictional. This is a classroom model for research, unsuitable for emergency use.")}
      </p>
      <details className="field-photo">
        <summary>{tx("Team field photo")}</summary>
        <div>{tx("Reserved for a photograph taken by the ReLink team")}</div>
      </details>
      <h3>{tx("Follow a community")}</h3>
      <p>
        {tx("Select a location or choose Trace route. Blue shows a shortest available route. On either street map, a truck shows how much of a repair is complete. Its position is illustrative. Road access changes only after the entire repair. Click a road to change the starting closures and reset the clock.")}
      </p>
      <h3>{tx("Test your own priorities")}</h3>
      <p>
        {tx("Choose Build my plan and reorder the roads. Use my plan adds your schedule to the comparison and CSV. Editing closures keeps your remaining priorities and adds newly blocked roads at the end. Reset or change the scenario to clear your plan.")}
      </p>
      <h3>{tx("Try the proposal example")}</h3>
      <p>
        {tx("Select")} <b>{tx("Two roads")}</b> {tx("with one crew. Road X takes four hours and serves 3,000 residents. Road Y takes two and serves 500. Both schedules finish at hour six.")}
      </p>
      <div className="calc">
        {tx("Y first · 500 × 2 + 3,000 × 6 =")} <b>19,000</b>
        <br />{tx("X first · 3,000 × 4 + 500 × 6 =")} <b>15,000</b>
      </div>
      <h3>{tx("What the numbers mean")}</h3>
      <p>
        <b>{tx("Isolation")}</b> {tx("counts people without a route multiplied by hours until a route returns. One hundred people isolated for two hours incur 200 person-hours.")}
      </p>
      <p>
        <b>{tx("Detour burden")}</b> {tx("applies to people with a slower route. It sums extra hospital travel minutes × residents × hours in each state. This measures exposure to longer journeys, without assuming actual trips.")}
      </p>
      <h3>{tx("Three scheduling rules")}</h3>
      <p>
        <b>ReLink</b> {tx("evaluates every repair order for up to seven closures. It minimizes isolation, then detour burden, then the last repair time. On a tie, it keeps the shortest-first schedule if that is optimal.")}
      </p>
      <p>
        <b>{tx("Shortest first")}</b> {tx("ranks repairs by duration.")} <b>{tx("Largest first")}</b> {tx("ranks each road by the residents it would reconnect alone at hour zero, breaking ties by shorter repairs.")}
      </p>
      <h3>{tx("Compare crew counts")}</h3>
      <p>
        {tx("Experiments runs all three crew counts locally with your current closures and repair estimates. Longest wait ends when every populated community has a hospital route, even if some still face detours. Benchmarks uses a separate fixed set of simulated cases.")}
      </p>
      <h3>{tx("Photography")}</h3>
      <p>{tx("The photographs show each region. The emergencies and falling snow are simulated. Images were resized and converted to WebP. Their original licences apply.")}</p>
      <ul className="sources">
        {villages.map(v=><li key={v.name}><a href={'https://commons.wikimedia.org/wiki/File:'+v.file}
          target="_blank" rel="noreferrer">{v.title}</a> · {v.author} · <a href={'https://creativecommons.org/licenses/'+v.path+'/'}
          target="_blank" rel="noreferrer">{v.license}</a> {tx("· resized WebP, responsive crop")}</li>)}
        <li><a href="https://commons.wikimedia.org/wiki/File:Kinnaur_Kailash.jpg" target="_blank" rel="noreferrer">Kinnaur Kailash</a> · Motohiro Sunouchi (snotch) · Public domain</li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Kinnaur_way.JPG" target="_blank" rel="noreferrer">Kinnaur way</a> · Anusharma · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Evening_on_confluence_of_Mula-Mutha_river_banks,_Bund_Garden,_Pune.jpg" target="_blank" rel="noreferrer">Evening on confluence of Mula-Mutha river banks, Bund Garden, Pune</a> · RTmhasvai · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></li>
      </ul>
      <h3>{tx("Model assumptions")}</h3>
      <p>
        {tx("Roads run both ways. All crews can reach all sites immediately, work independently and start the next job as soon as available. Repairs cannot be interrupted. Multiple jobs finishing together count as a single restoration event. A repair can reconnect nobody until a second link opens.")}
      </p>
      <p>
        {tx("NetworkX computes shortest paths for each allowed closure set. The browser uses those results to compare schedules locally. The main drill does not use live traffic or elevation to estimate travel time. In Live drill, the terrain view shows elevation for context. No crews are dispatched.")}
      </p>
    </div>
  )
}

export function createCsv(n: Network, cfg: Config, plans: Plan[],hi=false) {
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
  return encodeCsv(hi?rows.map(row=>row.map(v=>typeof v==='string'?translate(v,true):v)):rows)
}

export function encodeCsv(rows: (string | number)[][]) {
  return rows
    .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
    .join('\r\n')
}

export function download(n: Network, cfg: Config, plans: Plan[],hi=false) {
  saveCsv(createCsv(n, cfg, plans,hi), 'ReLink-' + n.name.replaceAll(' ', '-') + (n.preset ? '-' + n.preset : '') + '.csv')
}

export function saveCsv(csv: string, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
