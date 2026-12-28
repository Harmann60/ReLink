import { createRoot } from 'react-dom/client'
import { useEffect, useState, useMemo, useRef } from 'react'
import {
  Menu,
  BookOpen,
  Flag,
  FlaskConical,
  Download,
  ChartNoAxesColumn,
  ChevronDown,
  UsersRound,
  Route,
  Check,
  ArrowRight,
  RotateCcw,
  SlidersHorizontal,
  Truck,
  Pause,
  Play,
  Map as MapIcon,
  Mountain,
  Snowflake,
  Building2,
  TrendingDown,
  GitFork,
  StepForward,
  StepBack,
  ListOrdered,
  Expand,
  Shrink,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react'
import data from './networks.json'
import { snowDrill } from './winter'
import { validateNetwork } from './validateNetwork'
import {
  manualPlan,
  reconcileOrder,
  initial,
  closed,
  stateAt,
  type Config,
  type Network,
  type Plan,
} from './engine'
import { MapView, number } from './MapView'
import { Editor, Dialog, Method, download } from './Details'
import { Experiments } from './Experiments'
import { StreetMap } from './StreetMap'
import { Operations } from './ops/Operations'
import { Masthead } from './Masthead'
import { AccessTimeline, OrderEditor, RouteDetail } from './Recovery'
import '@bklit/ui/styles.css'
import './style.css'
import { Compare } from './Comparison'
import './recovery.css'
import './studio.css'
import './opening.css'
import { StreetTest } from './StreetTest'
import { RouteAudit } from './RouteAudit'
import './audit.css'
import { FieldPlanner } from './FieldPlanner'
import { defaults, type Settings } from './field'
import './field.css'
import { LiveDrill } from './live/LiveDrill'
import { Challenge } from './Challenge'
import { useOptimizer, AccessMeter } from './Optimizer'

const networks: Network[] = data.map(validateNetwork)
const winter = snowDrill(networks.find(n => n.id === 'kalpa')!)
const maps = [...networks, winter]
const sceneId = (n: Network) => n.preset ?? n.id
type Modal = 'Operations' | 'Live drill' | 'Build my plan' | 'Edit scenario' | 'How it works' | 'Compare plans' | 'Experiments' | 'Field planner' | 'Street test' | 'Route audit' | 'First road challenge' | null

function Brand() {
  return (
    <div className="brand">
      ReLink
    </div>
  )
}

function Benefit({ plans, onCompare, study }: { plans: Plan[]; onCompare: () => void; study: () => void }) {
  const best = plans[0]
  const base = plans[3] ?? plans[1]
  const comparison = plans[3] ? 'your plan' : 'shortest first'
  const travel = best.isolation === base.isolation && base.delay > best.delay
  const key = travel ? 'delay' : 'isolation'
  const saved = base[key] - best[key]
  const pct = saved ? (100 * saved) / base[key] : 0
  return (
    <div className="benefit">
      <strong>
        <TrendingDown size={19} />
        {saved
          ? (pct < 0.1 ? '<0.1' : Number(pct.toFixed(1))) +
            '% less ' +
            (travel ? 'detour burden' : 'isolation')
          : 'Same isolation as ' + comparison}
      </strong>
      <p>
        {saved
          ? travel
            ? 'ReLink reduces detour burden vs. ' + comparison + '.'
            : 'ReLink saves ' + number(saved) + ' person-hours vs. ' + comparison + '.'
          : best.finish < base.finish
            ? 'ReLink finishes all repairs earlier.'
            : 'Both plans have equal total access loss.'}
      </p>
      <div className="compare-links">
        <button onClick={onCompare}>Compare all plans <ArrowRight size={15} /></button>
        <button onClick={study}>Compare crews <UsersRound size={15} /></button>
      </div>
    </div>
  )
}

function App() {
  const [region, setRegion] = useState(maps.indexOf(winter))
  const [street, setStreet] = useState(true)
  const geographic = ['pune', 'kalpa'].includes(maps[region].id)
  const View = geographic && street ? StreetMap : MapView
  const n = maps[region]
  const winterDrill = n.preset === 'snow'
  const [cfg, setCfg] = useState(() => initial(n))
  const [field, setField] = useState<Settings | null>(null)
  const fieldSettings = useMemo(() => field ?? defaults(n, cfg), [n, cfg, field])
  const [strategy, changeStrategy] = useState(0)
  const [t, seek] = useState(0)
  const [playing, play] = useState(false)
  const [speed, speedTo] = useState(1)
  const [place, setPlace] = useState('Kalpa')
  const [modal, setModal] = useState<Modal>(null)
  const [hot, highlight] = useState(-1)
  const [notice, tell] = useState('')
  const [order, setOrder] = useState<number[] | null>(null)
  const [site, select] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Element && !event.target.closest('header .nav')) setMenuOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButton.current?.focus()
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', escape)
    }
  }, [menuOpen])
  const [focus, setFocus] = useState(false)
  const { plans: standard, status } = useOptimizer(n, cfg)
  const [expanded, expand] = useState(false)
  useEffect(() => {
    if (!expanded) return
    function leave() {
      if (!document.fullscreenElement) expand(false)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') closeMap()
    }
    document.addEventListener('fullscreenchange', leave)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('fullscreenchange', leave)
      window.removeEventListener('keydown', key)
    }
  }, [expanded])
  function closeMap() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    expand(false)
  }
  function toggleMap() {
    if (expanded) return closeMap()
    expand(true)
    document
      .querySelector<HTMLElement>('.map-card')
      ?.requestFullscreen?.()
      .catch(() => {})
  }
  const plans = useMemo(
    () => (order ? [...standard, manualPlan(n, cfg, order)] : standard),
    [order, standard, n, cfg],
  )
  useEffect(() => {
    if (!focus || modal || expanded) return
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocus(false)
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [focus, modal, expanded])
  const plan = plans[strategy]
  const snap = stateAt(plan, t)
  const count = closed(n, snap.mask).length
  const crew = cfg.crews
  const SceneIcon = { city: Building2, example: GitFork, pune: MapIcon, snow: Snowflake }[sceneId(n)] ?? Mountain
  const done = t === plan.finish
  function jump(hour: number) {
    play(false)
    seek(hour)
  }
  function open(id: Modal) {
    play(false)
    setModal(id)
    highlight(-1)
  }
  function update(c: Config, clear = false) {
    if (clear || c.mask !== cfg.mask || c.crews !== cfg.crews) setField(null)
    if (clear || !c.mask) {
      setOrder(null)
      if (strategy === 3) changeStrategy(0)
    } else if (order) setOrder(reconcileOrder(n, c, order))
    setCfg(c)
    jump(0)
    highlight(-1)
    tell('')
  }
  const [revision, bump] = useState(0)
  function reset(r = region) {
    bump((v) => v + 1)
    setPlace(maps[r].id === 'pune' ? 'Pune' : 'Kalpa')
    setStreet(true)
    setRegion(r)
    select(0)
    update(initial(maps[r]), true)
    changeStrategy(0)
    speedTo(1)
  }
  function toggle(i: number) {
    if (!(cfg.mask & (1 << i)) && plan.jobs.length >= n.limit) {
      tell('Up to seven closures. Reopen a road before blocking another.')
      return
    }
    update({ ...cfg, mask: cfg.mask ^ (1 << i) })
  }
  useEffect(() => {
    if (!playing) return
    if (t >= plan.finish) {
      play(false)
      return
    }
    const id = setTimeout(() => seek((v) => Math.min(plan.finish, v + 0.25)), 250 / speed)
    return () => clearTimeout(id)
  }, [t, playing, speed, plan])
  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => tell(''), 4500)
    return () => clearTimeout(id)
  }, [notice])
  function scrollToMap() {
    document.getElementById('recovery-map')?.scrollIntoView({ block: 'start' })
  }
  const recovery = { n, plan, t, site, jump, select }
  return (
    <div className={focus ? 'focus-mode' : 'dashboard'}>
      <header>
        <div className="wrap nav" onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
        }}>
          <Brand />
          <button className="menu-button" aria-controls="main-menu" aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'} ref={menuButton}
            onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
          <nav id="main-menu" aria-label="Main" className={menuOpen ? 'is-open' : ''}
            onClick={() => setMenuOpen(false)}>
            <button className="active" onClick={scrollToMap}>
              <MapIcon />
              Simulator
            </button>
            <button onClick={() => open('Operations')}>Operations</button>
            {geographic && <button onClick={() => open('Live drill')}>Live drill</button>}
            <button onClick={() => open('Compare plans')}>
              <ChartNoAxesColumn />
              Comparison
            </button>
            <button onClick={() => open('Experiments')}>
              <FlaskConical />
              Experiments
            </button>
            <button onClick={() => open('How it works')}>
              <BookOpen />
              How it works
            </button>
          </nav>
          <button className="outline" onClick={() => { setMenuOpen(false); download(n, cfg, plans) }}>
            <Download />
            Export CSV
          </button>
        </div>
      </header>

      <Masthead place={place} choose={setPlace} operations={() => open('Operations')} n={n} mask={cfg.mask} map={scrollToMap} scene={sceneId(n)} isolated={number(plan.timeline[0].isolated)}
        challenge={plan.jobs.length > 1 ? () => open('First road challenge') : undefined}
        change={(id) => {
          const next = maps.findIndex(m => sceneId(m) === id)
          if (next >= 0 && next !== region) reset(next)
        }}
        start={() => document.getElementById('simulator')?.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        })}
      />
      <main className="wrap" id="simulator">
        <section className="row page-title">
          <div>
            <h2>
              {n.name} <span className="event-label">{n.event}</span>
            </h2>
            {geographic ? (
              <div className="audit-link">
                <button onClick={() => open('Street test')}><GitFork /> Street test</button>
                <button onClick={() => open('Route audit')}><Route /> Route audit</button>
              </div>
            ) : <p>Fictional network · Classroom simulation</p>}
          </div>
          <div className="tools">
            {geographic && <button className="live-entry" onClick={()=>open('Live drill')}><Play/>Live drill</button>}
            <label className="outline pick scenario-picker">
              <SceneIcon />
              <span>Change scenario</span>
              <select
                aria-label="Scenario"
                value={region}
                onChange={(e) => reset(Number(e.target.value))}
              >
                {maps.map((v, i) => (
                  <option key={i} value={i}>
                    {v.name} · {v.event}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
            <button
              className="outline"
              title="Reset scenario"
              aria-label="Reset scenario"
              onClick={() => reset()}
            >
              <RotateCcw />
            </button>
            <button className="open-field" onClick={() => open('Field planner')}>
              <Truck /> Field planner
            </button>
            <button className="primary" onClick={() => open('Edit scenario')}>
              <SlidersHorizontal />
              Edit scenario
            </button>
          </div>
        </section>
        <section className="stats" aria-label="Scenario metrics">
          <div>
            <div>
              Blocked roads
              <b>
                {count} <small>/ {n.roads.length}</small>
              </b>
            </div>
          </div>
          <div>
            <div>
              People isolated<b>{number(snap.isolated)}</b>
            </div>
          </div>
          <div>
            <div>
              People on detours<b>{number(snap.detour)}</b>
            </div>
          </div>
          <div>
            <div>
              {winterDrill ? 'Clearing time left' : 'Repairs remaining'}
              <b>
                {Number((plan.finish - t).toFixed(2))} <small>h</small>
              </b>
            </div>
          </div>
        </section>

        <AccessMeter n={n} plan={plan} t={t} isolated={snap.isolated} status={status} />
        <div className="workspace" id="recovery-map">
          <section className={'card map-card' + (expanded ? ' expanded' : '')}>
            {expanded && (
              <div className="full-meta">
                <b>{n.name} · Simulation</b>
                <span>
                  {number(snap.isolated)} isolated · {count} blocked
                </span>
              </div>
            )}
            <div className="row map-top">
              {geographic ? (
                <div className="views">
                  {['Street map', 'Diagram'].map((label, i) => (
                    <button
                      key={label}
                      aria-pressed={street === (i === 0)}
                      onClick={() => {
                        if (expanded && i === 1) closeMap()
                        setStreet(i === 0)
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ) : (
                <h2>Road network</h2>
              )}
              <div className="map-tools">
                <label className="pick trace">
                  <Route size={16} />
                  <select
                    aria-label="Trace hospital route"
                    value={site}
                    onChange={(e) => select(Number(e.target.value))}
                  >
                    <option value={0}>Trace route</option>
                    {n.nodes.slice(1).map((v, i) => (
                      <option key={i} value={i + 1}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </label>
                {geographic && street && (
                  <button
                    title={expanded ? 'Exit full screen' : 'Full-screen map'}
                    onClick={toggleMap}
                  >
                    {expanded ? <Shrink /> : <Expand />}
                  </button>
                )}
                {!expanded && (
                  <button
                    title={focus ? 'Exit focus mode' : 'Focus mode'}
                    aria-pressed={focus}
                    onClick={() => {
                      setFocus(!focus)
                      window.scrollTo(0, 0)
                    }}
                  >
                    {focus ? <Minimize2 /> : <Maximize2 />}
                  </button>
                )}
              </div>
            </div>
            <View
              n={n}
              key={revision}
              cfg={cfg}
              snap={snap}
              toggle={toggle}
              hot={hot}
              setHot={highlight}
              origin={site}
              select={select}
              jobs={plan.jobs}
              hour={t}
              speed={speed}
              playing={playing}
            />
            {expanded && notice && <span className="full-warning">{notice}</span>}
            {site > 0 && <RouteDetail {...recovery} />}
            <div className="legend">
              <span>
                <i className="sample closed" />
                Blocked
              </span>
              <span>
                <i className="sample open" />
                Open
              </span>
              <span>
                <i className="sample fixed" />
                {winterDrill ? 'Cleared' : 'Repaired'}
              </span>
              <span>
                <i className="sample isolated" />
                Isolated
              </span>
              <span>
                <i className="sample slower" />
                Detour
              </span>
              <span>
                <i className="sample normal" />
                Connected
              </span>
            </div>
            <div className="playbar">
              <button
                className="play"
                disabled={!plan.finish}
                title={playing ? 'Pause' : done ? 'Replay' : 'Play recovery'}
                onClick={() => {
                  if (done) seek(0)
                  play(!playing)
                }}
              >
                {playing ? (
                  <Pause fill="currentColor" />
                ) : done && plan.finish ? (
                  <RotateCcw />
                ) : (
                  <Play fill="currentColor" />
                )}
              </button>
              <button
                title="Previous repair"
                disabled={!t}
                onClick={() => jump(plan.timeline.filter((s) => s.at < t).at(-1)?.at || 0)}
              >
                <StepBack />
              </button>
              <button
                title="Next repair"
                disabled={done}
                onClick={() => jump(plan.timeline.find((s) => s.at > t)?.at ?? 0)}
              >
                <StepForward />
              </button>
              <div className="track">
                {plan.timeline.slice(1, -1).map((event) => (
                  <i key={event.at} style={{ left: (event.at / plan.finish) * 100 + '%' }} />
                ))}
                <input
                  aria-label="Simulation hour"
                  type="range"
                  max={plan.finish || 1}
                  min={0}
                  step=".25"
                  value={t}
                  disabled={!plan.finish}
                  onChange={(e) => jump(Number(e.target.value))}
                  style={{
                    background:
                      'linear-gradient(to right, var(--accent) ' +
                      (t / (plan.finish || 1)) * 100 +
                      '%, #e0e6e8 0)',
                  }}
                />
              </div>
              <div className="clock">
                {t}h <span>/ {plan.finish}h</span>
              </div>
              <button
                className="speed"
                title="Change playback speed"
                onClick={() => speedTo(speed === 4 ? 1 : speed * 2)}
              >
                {speed}×
              </button>
            </div>
          </section>

          <aside className="card plan">
            <div className="row">
              <h2>{winterDrill ? 'Snow clearance' : 'Restoration plan'}</h2>
              <label className="pick crew">
                <select
                  aria-label="Crews"
                  value={crew}
                  onChange={(e) => update({ ...cfg, crews: Number(e.target.value) })}
                >
                  {[1, 2, 3].map((i) => (
                    <option key={i} value={i}>
                      {i} {i === 1 ? 'crew' : 'crews'}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} />
              </label>
            </div>
            <div className="tabs">
              {plans.map((p, i) => (
                <button
                  key={i}
                  aria-pressed={i === strategy}
                  onClick={() => {
                    changeStrategy(i)
                    jump(0)
                  }}
                >
                  {p.strategy}
                </button>
              ))}
            </div>
            <div className="row total">
              <span>Isolation across plan</span>
              <span>
                <b>{number(plan.isolation)}</b> person-hours
              </span>
            </div>
            <div className="jobs">
              {plan.jobs.map((j, i) => {
                const v = plan.timeline.find((s) => s.at === j.end)!
                const done = t >= j.end
                const shared = v.reopened.length > 1
                const more = shared
                  ? v.reopened[0] === j.road
                    ? 'Together +' + number(v.restored)
                    : 'Shared completion'
                  : v.restored
                    ? '+' + number(v.restored) + ' reconnected'
                    : v.extra < stateAt(plan, j.end - 0.01).extra
                      ? 'Shorter hospital trips'
                      : 'No new connections'
                return (
                  <button
                    key={j.road}
                    className={'job ' + (done ? 'complete' : t >= j.start ? 'working' : '')}
                    onClick={() => jump(j.end)}
                    title={
                      'Jump to hour ' + j.end + (v.people.length ? ' · ' + v.people.join(', ') : '')
                    }
                    onMouseEnter={() => highlight(j.road)}
                    onMouseLeave={() => highlight(-1)}
                    onFocus={() => highlight(j.road)}
                    onBlur={() => highlight(-1)}
                  >
                    <span className="rank">{done ? <Check size={15} /> : i + 1}</span>
                    <span className="job-name">
                      <b>{n.roads[j.road].name}</b>
                      <small>
                        {crew > 1 ? 'C' + (j.crew + 1) + ' · ' : ''}
                        {more}
                      </small>
                    </span>
                    {!done && t >= j.start && (
                      <span
                        className="job-progress"
                        style={{ width: (100 * (t - j.start)) / (j.end - j.start) + '%' }}
                      />
                    )}
                    <span className="hours">
                      {j.start}–{j.end} h
                    </span>
                  </button>
                )
              })}
              {plan.jobs.length === 0 && (
                <div className="empty">
                  <Check />
                  All roads are open.
                  <br />
                  Select a road to simulate a closure.
                </div>
              )}
            </div>
            {plan.jobs.length > 0 && (
              <div className="plan-actions">
                <button className="outline plan-builder" onClick={() => open('Build my plan')}>
                  <ListOrdered />
                  {order ? 'Edit my plan' : 'Build my plan'}
                </button>
                {plan.jobs.length > 1 && <button className="outline plan-builder" onClick={() => open('First road challenge')}>
                  <Flag /> Challenge
                </button>}
              </div>
            )}
            <Benefit plans={plans} onCompare={() => open('Compare plans')}
              study={() => open('Experiments')} />
          </aside>
        </div>
        <AccessTimeline
          {...recovery}
          select={(i) => {
            select(i)
            scrollToMap()
          }}
        />
        <footer>
          <span>Classroom simulation only · No live traffic or emergency data</span>
          <span>ReLink · PBL-2</span>
        </footer>
      </main>
      {notice && (
        <div role="alert">
          {notice}
          <button title="Dismiss" onClick={() => tell('')}>
            <X />
          </button>
        </div>
      )}
      {modal && (
        <Dialog title={modal} close={() => open(null)}>
          {modal === 'Operations' ? (
            <Operations region={place} n={n} cfg={cfg} />
          ) : modal === 'Live drill' ? (
            <LiveDrill n={n} cfg={cfg} original={plan} hour={t}/>
          ) : modal === 'First road challenge' ? (
            <Challenge n={n} cfg={cfg} />
          ) : modal === 'Street test' ? (
            <StreetTest n={n} cfg={cfg} />
          ) : modal === 'Route audit' ? (
            <RouteAudit n={n} cfg={cfg} />
          ) : modal === 'Field planner' ? (
            <FieldPlanner n={n} cfg={cfg} manual={order} settings={fieldSettings} save={setField} />
          ) : modal === 'Build my plan' ? (
            <OrderEditor
              n={n}
              cfg={cfg}
              best={plans[0]}
              seed={order ?? closed(n, cfg.mask)}
              apply={(ids) => {
                setOrder(ids)
                changeStrategy(3)
                jump(0)
                open(null)
              }}
            />
          ) : modal === 'Edit scenario' ? (
            <Editor
              n={n}
              config={cfg}
              apply={(d) => {
                open(null)
                update(d)
              }}
            />
          ) : modal === 'Experiments' ? (
            <Experiments n={n} cfg={cfg} order={order} strategy={strategy}
              useOrder={(crews, ids) => {
                open(null)
                update({ ...cfg, crews })
                setOrder([...ids])
                changeStrategy(3)
                select(0)
                requestAnimationFrame(scrollToMap)
              }}
              apply={(crews, policy, location = 0, hour = 0) => {
                open(null)
                update({ ...cfg, crews })
                changeStrategy(policy)
                select(location)
                jump(hour)
                requestAnimationFrame(scrollToMap)
              }}
            />
          ) : modal === 'How it works' ? (
            <Method />
          ) : (
            <Compare plans={plans} n={n} currentTime={t} replay={(policy, hour) => {
              open(null)
              changeStrategy(policy)
              jump(hour)
              requestAnimationFrame(scrollToMap)
            }} />
          )}
        </Dialog>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
