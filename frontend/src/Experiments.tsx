import {useText as useCopy,useHindi} from './locale'
import {useRemember} from './remember'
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


export function Experiments({ n, cfg, order, strategy, apply, useOrder }: Props) {
  const tx=useCopy()
  const crewLabel=(i:number)=>i+' '+tx(i===1?'crew':'crews')
  const hi=useHindi()
  const [view, setView] = useRemember('Experiments.tsx.view','impact')
  const [policy, setPolicy] = useRemember(JSON.stringify([n.id,n.preset,cfg,order])+'Experiments.tsx.policy',strategy)
  const [choice, choose] = useRemember(JSON.stringify([n.id,n.preset,cfg,order])+'Experiments.tsx.choice',cfg.crews === 1 ? 2 : cfg.crews)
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
      <div className="study-nav" role="group" aria-label={tx('Experiment view')}>
        <button aria-pressed={view === 'impact'} onClick={() => setView('impact')}>{tx("Crew impact")}</button>
        <button aria-pressed={view === 'archive'} onClick={() => setView('archive')}>{tx("Benchmarks")}</button>
        <button aria-pressed={view === 'search'} onClick={() => setView('search')}>{tx("Solver lab")}</button>
      </div>
      {view === 'search' ? <SolverLab n={n} cfg={cfg} study={study} useOrder={useOrder} /> :
        view === 'archive' ? <Benchmarks initialCrews={cfg.crews} /> : (
        <>
          <div className="dlg-content study" key="impact">
            <div className="study-controls">
              <div>
                <strong>{n.name}</strong>
                <p>{selected.plan.jobs.length} {tx("simulated closures · Local solver")}</p>
              </div>
              <select aria-label={tx('Study strategy')} value={policy} onChange={(e) => setPolicy(Number(e.target.value))}>
                {study[0].map(({ plan }, i) => <option key={i} value={i}>{tx(plan.strategy)}</option>)}
              </select>
            </div>
            <div className="crew-plot" role="group" aria-label={tx('Choose a crew count')}>
              <div className="crew-line axes">
                <span>{tx("Crews")}</span><span>{tx("Isolation")} <small>{tx("(person-hours)")}</small></span>
                <span>{tx("Longest wait")}</span><span>{tx("All repairs")}</span>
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
                <b>{crewLabel(choice)} {tx("vs")} {crewLabel(comparison)}</b>
                <p>{hi?<>Δ {tx('Isolation')} · {number(selected.plan.isolation-previous.plan.isolation)} {tx('person-hours')} · Δ {tx('Finish')} {selected.plan.finish-previous.plan.finish} घं</>:<>{delta.isolation.charAt(0).toUpperCase() + delta.isolation.slice(1)} · {delta.finish}</>}</p>
                {later.length > 0 && <p className="later">{tx("Longer waits for")} {later.map((v) => v.name).join(', ')}.</p>}
              </div>
            </div>
            {places.length ? <>
              <h3>{tx("Time until hospital access")}</h3>
              <p>{tx("Choose a time to replay the first available route on the map.")}</p>
              <table className="waits">
                <thead><tr><th>{tx("Community")}</th>{workforce.map((c) =>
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
            </> : <p className="no-wait">{tx("Everyone has a hospital route from the start.")}</p>}
          </div>
          <div className="row dlg-actions study-actions">
            <button className="text" onClick={() =>
              saveCsv(encodeCsv(studyRows(n, cfg, study)), 'ReLink-' + n.id + '-crews.csv')}>
              <Download /> {tx("Study CSV")}
            </button>
            <button className="primary" onClick={() => apply(choice, policy)}>
              {tx("Run with")} {crewLabel(choice)}
            </button>
          </div>
        </>
      )}
    </>
  )
}

function Benchmarks({ initialCrews }: { initialCrews: number }) {
  const tx=useCopy()
  const crewLabel=(i:number)=>i+' '+tx(i===1?'crew':'crews')
  const [crews, change] = useRemember('Experiments.tsx.crews',initialCrews)
  const [metric, select] = useRemember<Metric>('Experiments.tsx.metric','isolation')
  const rows = benchmark.cases.map((item) => ({
    item, values: item.runs[crews - 1].plans.map((p) => p[metric]),
  }))
  const lower = rows.filter(({ values: [a, b] }) => a < b).length
  const equal = rows.filter(({ values: [a, b] }) => a === b).length
  return (
    <>
      <div className="dlg-content study" key="archive">
        <div className="study-controls">
          <select aria-label={tx('Benchmark metric')} value={metric}
            onChange={(e) => select(e.target.value as Metric)}>
            {Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <select aria-label={tx('Benchmark crews')} value={crews}
            onChange={(e) => change(Number(e.target.value))}>
            {workforce.map((c) => <option key={c} value={c}>{crewLabel(c)}</option>)}
          </select>
        </div>
        <p>{tx("Fixed simulations with default inputs. Changes in the simulator stay separate.")}</p>
        {metric === 'delay' && <p>{tx("Detour burden sums extra travel minutes across residents and hours (person-minutes × hours).")}</p>}
        <div className="score-line" aria-live="polite">
          <b>{tx("ReLink vs shortest first")}</b>
          <span>{lower} {tx("lower ·")} {equal} {tx("tied ·")} {rows.length - lower - equal} {tx("higher")}</span>
        </div>
        <table className="bench-table">
          <thead><tr><th>{tx("Network")}</th><th>ReLink</th><th>{tx("Shortest first")}</th><th>{tx("Largest first")}</th></tr></thead>
          <tbody>{rows.map(({ item, values }) => (
            <tr key={item.id}>
              <td>{item.id === 'city' ? 'Pune (fictional)' : item.name}</td>
              {values.map((value, j) => <td key={j} className={value === Math.min(...values) ? 'marked' : ''}>
                {number(value)}
              </td>)}
            </tr>
          ))}</tbody>
        </table>
        <p>{tx("Highlighting marks the lowest value in each row, including ties. ReLink prioritizes isolation, then detour burden, then completion time. A smaller total can mean a longer wait for one community.")}</p>
        <details>
          <summary>{tx("Sources and study ID")}</summary>
          <p>{benchmark.assumptions} {tx("Pune Central and Kinnaur use mapped corridors © OpenStreetMap contributors (ODbL). All other networks are fictional. Tree, ring and ladder labels include the generation seed.")}</p>
          <code>{benchmark.resultHash}</code>
        </details>
      </div>
      <div className="row dlg-actions study-actions">
        <small>{tx("All crew counts")}</small>
        <button className="primary" onClick={() => saveCsv(encodeCsv(benchmarkRows()), 'ReLink-benchmarks.csv')}>
          <Download /> {tx("Benchmark CSV")}
        </button>
      </div>
    </>
  )
}
