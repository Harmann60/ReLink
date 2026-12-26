import { useMemo, useState } from 'react'
import { ArrowUpRight, Download, UsersRound } from 'lucide-react'
import { encodeCsv, saveCsv } from './Details'
import { number } from './MapView'
import { type Config, type Network } from './engine'
import { benchmarkRows, crewStudy, difference, studyRows, workforce } from './study'
import benchmark from './benchmarks.json'
import { SolverLab } from './SolverLab'
import './experiments.css'

interface Props {
  n: Network
  cfg: Config
  order: number[] | null
  strategy: number
  useOrder: (crews: number, order: number[]) => void
  apply: (crews: number, policy: number, site?: number, hour?: number) => void
}

const labels = {
  isolation: 'Isolation (person-hours)',
  longest: 'Longest wait (h)',
  finish: 'Repairs complete (h)',
  delay: 'Detour burden',
}
type Metric = keyof typeof labels
const crewLabel = (i: number) => i === 1 ? '1 crew' : i + ' crews'

export function Experiments({ n, cfg, order, strategy, apply, useOrder }: Props) {
  const [view, setView] = useState('impact')
  const [policy, setPolicy] = useState(strategy)
  const [choice, choose] = useState(cfg.crews === 1 ? 2 : cfg.crews)
  const study = useMemo(() => crewStudy(n, cfg, order), [n, cfg, order])
  const results = study.map((row) => row[policy])
  const selected = results[choice - 1]
  const max = Math.max(...results.map((r) => r.plan.isolation), 1)
  const places = n.nodes.map((v, id) => ({ ...v, id }))
    .filter((v) => v.population && results[0].wait[v.id] > 0)
    .sort((a, b) => results[0].wait[b.id] - results[0].wait[a.id])
  const comparison = choice === 1 ? 2 : choice - 1
  const previous = results[comparison - 1]
  const delta = difference(previous.plan, selected.plan)
  const later = places.filter((v) => selected.wait[v.id] > previous.wait[v.id])
  return (
    <>
      <div className="study-nav" role="group" aria-label="Experiment view">
        <button aria-pressed={view === 'impact'} onClick={() => setView('impact')}>Crew impact</button>
        <button aria-pressed={view === 'archive'} onClick={() => setView('archive')}>Benchmarks</button>
        <button aria-pressed={view === 'search'} onClick={() => setView('search')}>Solver lab</button>
      </div>
      {view === 'search' ? <SolverLab n={n} cfg={cfg} study={study} useOrder={useOrder} /> :
        view === 'archive' ? <Benchmarks initialCrews={cfg.crews} /> : (
        <>
          <div className="dlg-content study" key="impact">
            <div className="study-controls">
              <div>
                <strong>{n.name}</strong>
                <p>{selected.plan.jobs.length} simulated closures · Local solver</p>
              </div>
              <select aria-label="Study strategy" value={policy} onChange={(e) => setPolicy(Number(e.target.value))}>
                {study[0].map(({ plan }, i) => <option key={i} value={i}>{plan.strategy}</option>)}
              </select>
            </div>
            <div className="crew-plot" role="group" aria-label="Choose a crew count">
              <div className="crew-line axes">
                <span>Crews</span><span>Isolation <small>(person-hours)</small></span>
                <span>Longest wait</span><span>All repairs</span>
              </div>
              {results.map(({ crews, plan, longest }) => (
                <button className="crew-line" key={crews} aria-pressed={crews === choice}
                  onClick={() => choose(crews)} aria-label={crewLabel(crews) + ', ' + number(plan.isolation) +
                    ' person-hours of isolation, longest wait ' + longest + ' h, repairs complete ' + plan.finish + ' h'}>
                  <span><i />{crews}</span>
                  <span className="impact-bar">
                    <span><i style={{ width: (100 * plan.isolation / max) + '%' }} /></span>
                    <b>{number(plan.isolation)}</b>
                  </span>
                  <span>{longest} h</span><span>{plan.finish} h</span>
                </button>
              ))}
            </div>
            <div className="study-change" aria-live="polite">
              <UsersRound size={19} />
              <div>
                <b>{crewLabel(choice)} vs {crewLabel(comparison)}</b>
                <p>{delta.isolation.charAt(0).toUpperCase() + delta.isolation.slice(1)} · {delta.finish}</p>
                {later.length > 0 && <p className="later">Longer waits for {later.map((v) => v.name).join(', ')}.</p>}
              </div>
            </div>
            {places.length ? <>
              <h3>Time until hospital access</h3>
              <p>Choose a time to replay the first available route on the map.</p>
              <table className="waits">
                <thead><tr><th>Community</th>{workforce.map((c) =>
                  <th key={c} className={choice === c ? 'marked' : ''}>{crewLabel(c)}</th>)}</tr></thead>
                <tbody>
                  {places.map(({ name, id }) => (
                    <tr key={id}>
                      <td>{name}</td>
                      {results.map(({ crews, wait }) => (
                        <td key={crews} className={choice === crews ? 'marked' : ''}>
                          <button aria-label={'Replay ' + name + ' with ' + crewLabel(crews) + ' at hour ' + wait[id]}
                            onClick={() => apply(crews, policy, id, wait[id])}>
                            {wait[id]} h <ArrowUpRight />
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </> : <p className="no-wait">Everyone has a hospital route from the start.</p>}
          </div>
          <div className="row dlg-actions study-actions">
            <button className="text" onClick={() =>
              saveCsv(encodeCsv(studyRows(n, cfg, study)), 'ReLink-' + n.id + '-crews.csv')}>
              <Download /> Study CSV
            </button>
            <button className="primary" onClick={() => apply(choice, policy)}>
              Run with {crewLabel(choice)}
            </button>
          </div>
        </>
      )}
    </>
  )
}

function Benchmarks({ initialCrews }: { initialCrews: number }) {
  const [crews, change] = useState(initialCrews)
  const [metric, select] = useState<Metric>('isolation')
  const rows = benchmark.cases.map((item) => ({
    item, values: item.runs[crews - 1].plans.map((p) => p[metric]),
  }))
  const lower = rows.filter(({ values: [a, b] }) => a < b).length
  const equal = rows.filter(({ values: [a, b] }) => a === b).length
  return (
    <>
      <div className="dlg-content study" key="archive">
        <div className="study-controls">
          <select aria-label="Benchmark metric" value={metric}
            onChange={(e) => select(e.target.value as Metric)}>
            {Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <select aria-label="Benchmark crews" value={crews}
            onChange={(e) => change(Number(e.target.value))}>
            {workforce.map((c) => <option key={c} value={c}>{crewLabel(c)}</option>)}
          </select>
        </div>
        <p>Fixed simulations with default inputs. Changes in the simulator stay separate.</p>
        {metric === 'delay' && <p>Detour burden sums extra travel minutes across residents and hours (person-minutes × hours).</p>}
        <div className="score-line" aria-live="polite">
          <b>ReLink vs shortest first</b>
          <span>{lower} lower · {equal} tied · {rows.length - lower - equal} higher</span>
        </div>
        <table className="bench-table">
          <thead><tr><th>Network</th><th>ReLink</th><th>Shortest first</th><th>Largest first</th></tr></thead>
          <tbody>{rows.map(({ item, values }) => (
            <tr key={item.id}>
              <td>{item.id === 'city' ? 'Pune (fictional)' : item.name}</td>
              {values.map((value, j) => <td key={j} className={value === Math.min(...values) ? 'marked' : ''}>
                {number(value)}
              </td>)}
            </tr>
          ))}</tbody>
        </table>
        <p>Highlighting marks the lowest value in each row, including ties. ReLink prioritizes
          isolation, then detour burden, then completion time. A smaller total can mean a longer wait for one community.</p>
        <details>
          <summary>Sources and study ID</summary>
          <p>{benchmark.assumptions} Pune Central and Kinnaur use mapped corridors © OpenStreetMap
            contributors (ODbL). All other networks are fictional. Tree, ring and ladder labels include the generation seed.</p>
          <code>{benchmark.resultHash}</code>
        </details>
      </div>
      <div className="row dlg-actions study-actions">
        <small>All crew counts</small>
        <button className="primary" onClick={() => saveCsv(encodeCsv(benchmarkRows()), 'ReLink-benchmarks.csv')}>
          <Download /> Benchmark CSV
        </button>
      </div>
    </>
  )
}
