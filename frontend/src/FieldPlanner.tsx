import {useText as useCopy} from './locale'
import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, Download, Pause, Play, RotateCcw, StepForward } from 'lucide-react'
import { closed, impact, type Config, type Network } from './engine'
import { code, MapView, number } from './MapView'
import { StreetMap } from './StreetMap'
import { encodeCsv, saveCsv } from './Details'
import {
  defaults, fieldRequest, fieldRows, fieldStudy, movement, names, replayTrial, winners,
  type FieldPlan, type FieldStudy, type Settings,
} from './field'

interface Props {
  n: Network
  cfg: Config
  manual: number[] | null
  settings: Settings
  save: (s: Settings) => void
}

const pad = (v: number) => String(v).padStart(2, '0')
function clock(m: number) {
  return (m >= 1440 ? 'D' + (1 + Math.floor(m / 1440)) + ' ' : '') +
    pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60)
}
const hours = (m: number) => (m / 60).toLocaleString('en-US', { maximumFractionDigits: 2 })
const duration = (m: number) => Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + m % 60 + 'm' : '')

// Compare the complete independent response, including drive routes and every trial.
function canonical(value: unknown) {
  return JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v)
}
function useFieldVerification(body: ReturnType<typeof fieldRequest>, study: FieldStudy) {
  const [report, set] = useState<{ study: FieldStudy; status: string }>()
  const offline = location.protocol === 'file:'
  useEffect(() => {
    if (offline) return
    const controller = new AbortController()
    let active = true
    const timeout = setTimeout(() => controller.abort(), 9000)
    const debounce = setTimeout(async () => {
      try {
        const res = await fetch('/api/field', { method: 'POST', body: JSON.stringify(body),
          signal: controller.signal, headers: { 'Content-Type': 'application/json' } })
        if (!res.ok) throw Error()
        const match = canonical(await res.json()) === canonical(study)
        if (active) set({ study, status: match ? 'Browser and server calculations match' : 'Results differ · using local plan' })
      } catch {
        if (active) set({ study, status: 'Local plan · server unavailable' })
      } finally {
        clearTimeout(timeout)
      }
    }, 230)
    return () => {
      active = false
      controller.abort()
      clearTimeout(debounce)
      clearTimeout(timeout)
    }
  }, [body, study, offline])
  return offline ? 'Offline calculation' : report?.study === study ? report.status : 'Checking server…'
}

export function FieldPlanner({ n, cfg, settings: s, save, manual }: Props) {
  const tx=useCopy()
  const [view, setView] = useState('Dispatch')
  const [policy, setPolicy] = useState(0)
  const [trial, setTrial] = useState(0)
  const request = useMemo(() => fieldRequest(n, cfg, s, manual), [n, cfg, s, manual])
  const study = useMemo(() => fieldStudy(n, cfg, s, manual), [n, cfg, s, manual])
  const verify = useFieldVerification(request, study)
  const plans = useMemo(() => replayTrial(n, cfg, s, study, trial), [n, cfg, s, study, trial])
  const ids = closed(n, cfg.mask)
  function edit(changes: Partial<Settings>) {
    setTrial(0)
    save({ ...s, ...changes })
  }
  const openTrial = (index: number, method: number) => {
    setTrial(index)
    setPolicy(method)
    setView('Dispatch')
  }
  return <>
    <div className="field-nav" role="group" aria-label="Field study">
      {['Dispatch', 'Prerequisites', 'Stress test'].map(v =>
        <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{tx(v)}</button>)}
    </div>
    <div className="dlg-content field" key={view}>
      <div className="field-controls">
        <label>{tx("Staging point")}<select aria-label="Staging point" value={s.depot} onChange={e => edit({ depot: +e.target.value })}>
          {n.nodes.map((v, i) => <option key={i} value={i}>{v.name}</option>)}
        </select></label>
        <label>{tx("Crews")}<select aria-label="Field crews" value={s.crews} onChange={e => {
          const crews = +e.target.value
          edit({ crews, kits: s.crews === s.kits ? crews : Math.min(s.kits, crews) })
        }}>
          {[1, 2, 3].map(c => <option key={c}>{c}</option>)}
        </select></label>
        <label>{tx("Equipment sets")}<select aria-label="Equipment sets" value={s.kits} onChange={e => edit({ kits: +e.target.value })}>
          {[1, 2, 3].slice(0, s.crews).map(c => <option key={c}>{c}</option>)}
        </select></label>
        <label>{tx("Daily shift")}<select aria-label="Daily shift" value={s.shift} onChange={e => edit({ shift: +e.target.value })}>
          <option value={8}>{tx("8 hours")}</option><option value={12}>{tx("12 hours")}</option>
          <option value={0}>{tx("Continuous")}</option>
        </select></label>
      </div>
      {view === 'Dispatch' ? <>
        <div className="field-select">
          <select aria-label="Dispatch priority" value={policy} onChange={e => setPolicy(+e.target.value)}>
            {plans.map((_, i) => <option key={i} value={i}>{tx(names[i])}</option>)}
          </select>
          {trial > 0 && <button className="text" onClick={() => setTrial(0)}>{tx("Trial")} {trial} {tx("· Return to estimates")}</button>}
          <span>{n.name} · {ids.length} {tx("simulated closures")}</span>
        </div>
        <Replay key={policy + '/' + trial + '/' + JSON.stringify(s)} n={n} cfg={cfg}
          plan={plans[policy]} s={s} minutes={trial ? study.trials[trial-1].minutes : cfg.hours.map(h => h * 60)} />
        <div className="field-table priority-results">
          <table>
            <caption>{trial ? 'Trial ' + trial : tx('Estimated durations')} {tx("· Priority comparison")}</caption>
            <thead><tr><th>{tx("Priority")}</th><th>{tx("Isolation")}</th><th>{tx("Detours")}</th><th>{tx("Finish")}</th><th>{tx("Driving")}</th></tr></thead>
            <tbody>{plans.map((p, i) => <tr key={i} className={i === policy ? 'current' : ''}>
              <td>{tx(names[i])}</td>
              <td>{p.isolation === null ? '—' : hours(p.isolation)}</td>
              <td>{p.delay === null ? '—' : hours(p.delay)}</td>
              <td>{p.finish === null ? 'Stalled' : duration(p.finish)}</td>
              <td>{p.drive} {tx("min")}</td>
            </tr>)}</tbody>
          </table>
        </div>
        <p>{tx("Isolation in person-hours · Detours in person-minutes × hours")}</p>
        <details className="field-notes">
          <summary>{tx("How dispatch works")}</summary>
          <p>{tx("All crews leave from the staging point and finish each repair at the opposite end of the road. A crew takes one equipment set for travel and work. Each job must fit in the remaining shift. The next shift starts every 24 hours. The clock starts at zero and skips idle nights during playback.")}</p>
          <p>{tx("The first eligible road gets the closest available crew. ReLink order uses the original priority under these rules. Field plan searches every priority order for the least isolation, then detour burden, finish time and driving time. Repair and travel times are simulated estimates.")}</p>
        </details>
      </> : view === 'Prerequisites' ? <>
        <h3>{tx("Which repair has to finish first?")}</h3>
        <p>{tx("Crews need an open path to at least one end of each road. Add extra dependencies below. Circular requirements can leave work unfinished.")}</p>
        <div className="prereqs">
          {ids.map(i => <label key={i}><span>{code(i)} · {n.roads[i].name}</span>
            <select aria-label={'Before ' + n.roads[i].name} value={s.requires[i]} onChange={e =>
              edit({ requires: s.requires.map((v, j) => i === j ? +e.target.value : v) })}>
              <option value={-1}>{tx("No prerequisite")}</option>
              {ids.filter(j => j !== i).map(j => <option key={j} value={j}>{n.roads[j].name}</option>)}
            </select>
          </label>)}
        </div>
        {!ids.length && <p>{tx("All roads are open. Close a road in the simulator to plan a repair.")}</p>}
        <Blockers n={n} plan={study.plans[0]} s={s} />
        <button className="primary" onClick={() => openTrial(0, 0)}>{tx("Review dispatch")} <ChevronRight /></button>
      </> : <Stress study={study} settings={s} edit={edit} openTrial={openTrial} />}
    </div>
    <div className="row dlg-actions field-footer">
      <small>{verify}</small>
      <button className="text" onClick={() => { save(defaults(n, cfg)); setTrial(0); setPolicy(0) }}>
        <RotateCcw /> {tx("Reset rules")}</button>
      <button className="primary" onClick={() =>
        saveCsv(encodeCsv(fieldRows(n, cfg, s, study)), 'ReLink-' + n.id + '-field.csv')}>
        <Download /> {tx("Field CSV")}</button>
    </div>
  </>
}

function Blockers({ n, plan, s }: { n: Network; plan: FieldPlan; s: Settings }) {
  const tx=useCopy()
  if (!plan.blocked.length) return null
  return <div className="blocked-note" role="status">
    <strong>{tx("Dispatch stalled ·")} {plan.blocked.length} {tx("unfinished")}</strong>
    {plan.blocked.map(({ road, reason }) => <p key={road}>{n.roads[road].name} — {
      reason === 'shift' ? 'travel and work exceed a full shift' :
      reason === 'unreachable' ? 'neither endpoint is reachable' :
        'waiting for ' + n.roads[s.requires[road]].name}</p>)}
  </div>
}

function Replay({ n, cfg, plan, s, minutes }: {
  n: Network; cfg: Config; plan: FieldPlan; s: Settings; minutes: number[]
}) {
  const tx=useCopy()
  const [t, seek] = useState(0)
  const [playing, play] = useState(false)
  const [hot, highlight] = useState(-1)
  const [site, select] = useState(0)
  const [info, inspect] = useState(-1)
  const jobs = plan.jobs
  const legs = useMemo(() => movement(n, jobs), [n, jobs])
  const stop = Math.max(0, ...jobs.map(j => j.end))
  const next = Math.min(stop, ...legs.flatMap(j => [j.start, j.end]).filter(v => v > t))
  const active = jobs.some(j => j.depart <= t && t < j.end)
  useEffect(() => {
    if (!playing) return
    if (t >= stop) { play(false); return }
    const driving = jobs.some(j => j.depart <= t && t < j.start)
    const id = setTimeout(() => seek(active ? Math.min(next, t + (driving ? 1 : 5)) : next),
      active ? 100 : 480)
    return () => clearTimeout(id)
  }, [playing, jobs, stop, t, active, next])
  function jump(value: number) { play(false); seek(value) }
  const mask = jobs.reduce((m, j) => t >= j.end ? m ^ (1 << j.road) : m, cfg.mask)
  const snap = { at: t, mask, ...impact(n, mask), reopened: [], restored: 0, people: [] }
  const View = ['pune', 'kalpa'].includes(n.id) ? StreetMap : MapView
  const mapCfg = useMemo(() => ({ ...cfg, hours: minutes.map(m => +(m / 60).toFixed(2)) }), [cfg, minutes])
  return <>
    <Blockers n={n} plan={plan} s={s} />
    <div className="field-summary" aria-live="polite">
      <span><b>{plan.isolation === null ? '—' : hours(plan.isolation)}</b> {tx("person-hours isolated")}</span>
      <span><b>{plan.drive} {tx("min")}</b> {tx("crew travel")}</span>
      <span><b>{plan.finish === null ? 'Stalled' : duration(plan.finish)}</b> {tx(plan.finish === null ? 'Dispatch' : 'total time')}</span>
    </div>
    <div className="dispatch-grid">
      <div>
        <div className="field-map">
          <View n={n} cfg={mapCfg} snap={snap} hot={hot} setHot={highlight} origin={site}
            select={select} inspect jobs={legs} hour={t} speed={2.5} playing={playing}
            toggle={i => { inspect(i); const job = jobs.find(j => j.road === i); if (job) jump(job.depart) }} />
          <div className="field-player">
            <button disabled={!stop} aria-label={playing ? 'Pause dispatch' : 'Play dispatch'} onClick={() => {
              if (t === stop) seek(0)
              play(!playing)
            }}>{playing ? <Pause /> : <Play />}</button>
            <button disabled={t === stop} aria-label="Next dispatch event" onClick={() => jump(next)}><StepForward /></button>
            <input aria-label="Dispatch minute" type="range" min="0" max={stop || 1} disabled={!stop}
              value={t} onChange={e => jump(+e.target.value)} />
            <b>{clock(t)}</b>
          </div>
        </div>
        <p className="dispatch-caption"><b>{number(snap.isolated)} {tx("isolated")}</b> · {closed(n, mask).length} {tx("closed")}
          {t < stop && !active && ' · Waiting for next shift'}</p>
        {site > 0 && <p>{n.nodes[site].name} · {n.times[mask]![site] < 0 ?
          'No hospital route' : n.times[mask]![site] + ' min to hospital'}</p>}
        {info >= 0 && <p>{n.roads[info].name} · {mask & (1 << info) ? 'Closed' : 'Open'}</p>}
      </div>
      <div className="field-queue">
        <h3>{tx("Dispatch log")}</h3>
        {!jobs.length && <p>{plan.blocked.length ? 'No crew can start.' : 'All roads are open.'}</p>}
        {jobs.map(j => {
          const state = t >= j.end ? 'Open' : t >= j.start ? 'Repairing' : t >= j.depart ? 'Driving' : 'Queued'
          return <button key={j.road} onClick={() => { jump(j.depart); inspect(j.road) }}
            onMouseEnter={() => highlight(j.road)} onMouseLeave={() => highlight(-1)}
            onFocus={() => highlight(j.road)} onBlur={() => highlight(-1)}
            className={state === 'Repairing' || state === 'Driving' ? 'on-duty' : ''}>
            <span className="dispatch-name"><b>C{j.crew + 1} · {n.roads[j.road].name}</b><span>{tx(state)}</span></span>
            <small>{clock(j.depart)} · {j.start - j.depart} {tx("min drive to")} {n.nodes[j.entry].name}</small>
            <small>{tx("Repair")} {clock(j.start)} – {clock(j.end)}</small>
          </button>
        })}
      </div>
    </div>
  </>
}

function Stress({ study, settings, edit, openTrial }: {
  study: FieldStudy; settings: Settings; edit: (s: Partial<Settings>) => void
  openTrial: (trial: number, policy: number) => void
}) {
  const tx=useCopy()
  const best = study.trials.map(winners)
  return <>
    <h3>{tx("How often does the ranking change?")}</h3>
    <p>{tx("Each of 32 simulated trials varies repair times within the selected range. Every plan faces the same durations and keeps its initial priorities.")}</p>
    <div className="stress-controls">
      <label>{tx("Variation")}<select aria-label="Variation" value={settings.spread} onChange={e => edit({ spread: +e.target.value })}>
        {[0, 10, 25, 50].map(p => <option key={p} value={p}>±{p}%</option>)}
      </select></label>
      <label>{tx("Seed")}<input type="number" value={settings.seed} min="0" max="999999" onChange={e =>
        edit({ seed: Math.max(0, Math.min(999999, Math.floor(+e.target.value))) })} /></label>
    </div>
    <div className="field-table"><table>
      <thead><tr><th>{tx("Priority")}</th><th>{tx("Best or tied")}</th><th>{tx("Stalled")}</th><th>{tx("Median isolation")}</th></tr></thead>
      <tbody>{study.plans.map((_, i) => {
        const times = study.trials.flatMap(t => t.scores[i] ? [t.scores[i]![0]] : []).sort((a,b) => a-b)
        const m = Math.floor(times.length / 2)
        return <tr key={i}><td>{tx(names[i])}</td><td>{best.filter(run => run.includes(i)).length}</td>
          <td>{32 - times.length}</td><td>{times.length ? hours((times[m] + times[Math.floor((times.length-1)/2)]) / 2) : '—'}</td></tr>
      })}</tbody>
    </table></div>
    <p>{tx("Median person-hours include completed plans only. Ties count for each winner. Detours, finish time and crew travel break ties in that order.")}</p>
    <h3>{tx("Replay a trial")}</h3>
    <div className="trial-grid">
      {best.map((v, i) => <button key={i} className={!v.length ? 'stalled' : v.includes(0) ? '' : 'changed'}
        aria-label={'Trial ' + (i + 1) + ', ' + (v.length ? v.map(j => names[j]).join(' and ') + ' best' : 'all stalled')}
        onClick={() => openTrial(i + 1, v[0] ?? 0)}>{i + 1}{!v.length ? '!' : v.includes(0) ? '' : '*'}</button>)}
    </div>
    <p>{tx("* Another priority beats the field plan. ! All plans stall. Select a trial to replay it and switch priorities.")}</p>
  </>
}
