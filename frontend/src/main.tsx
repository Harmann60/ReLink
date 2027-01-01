import {useText as useCopy} from './locale'
import {useRemember,readPref,savePref} from './remember'
import stressStudy from '../../docs/field-results.csv?raw'
import recorded from '../../docs/operations-results.csv?raw'
import { createRoot } from 'react-dom/client'
import { useEffect, useState, useMemo, useRef } from 'react'
import {
  Menu,
  Flag,
  Download,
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
import { Terrain } from './terrain/Terrain'
import { StreetMap } from './StreetMap'
import { Operations } from './ops/Operations'
import { Presentation } from './presentation/Presentation'
import {Tour} from './Tour'
import type {Session} from './ops/session'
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
import {Moon,Sun} from 'lucide-react'
import {Hindi,translate,useHindi} from './locale'
import {Models} from './Models'
import {HistoryLab,Provenance} from './Evidence'
import {Validation} from './validation/Validation'
import {area,href,paths,readRoute,sceneId,type View} from './navigation'
import './workspace.css'
import './field-review.css'

const networks: Network[] = data.map(validateNetwork)
const winter = snowDrill(networks.find(n => n.id === 'kalpa')!)
const maps = [...networks, winter]
function requestedLayer(region:number) {
  const params=new URLSearchParams(location.hash.split('?')[1])
  return maps[region].id==='kalpa' && params.get('map')==='terrain' ? 2 : 0
}
const entry=readRoute(location.hash,maps)
type Modal = 'Guided exercise' | 'Validation' | 'History' | 'Operations' | 'Live drill' | 'Build my plan' | 'Edit scenario' | 'How it works' | 'Compare plans' | 'Experiments' | 'Field planner' | 'Street test' | 'Route audit' | 'First road challenge' | null

function Brand() {
  return (
    <div className="brand">
      ReLink
    </div>
  )
}

function Benefit({ plans, onCompare, study }: { plans: Plan[]; onCompare: () => void; study: () => void }) {
  const tx=useCopy(),hi=useHindi()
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
        {hi?(saved?Number(pct.toFixed(1))+'% '+(travel?'कम यात्रा भार':'कम प्रतीक्षा'):'कुल प्रतीक्षा समान'):saved
          ? (pct < 0.1 ? '<0.1' : Number(pct.toFixed(1))) +
            '% less ' +
            (travel ? 'detour burden' : 'isolation')
          : 'Same isolation as ' + comparison}
      </strong>
      <p>
        {hi?(saved?(plans[3]?'आपकी योजना':'पहले छोटी मरम्मत')+' से '+(travel?'कम यात्रा भार':number(saved)+' व्यक्ति-घंटे कम।'):
          best.finish<base.finish?'ReLink से काम पहले पूरा होता है।':'दोनों में कुल प्रतीक्षा समान है।'):saved
          ? travel
            ? 'ReLink reduces detour burden vs. ' + comparison + '.'
            : 'ReLink saves ' + number(saved) + ' person-hours vs. ' + comparison + '.'
          : best.finish < base.finish
            ? 'ReLink finishes all repairs earlier.'
            : 'Both plans have equal total access loss.'}
      </p>
      <div className="compare-links">
        <button onClick={onCompare}>{tx("Compare all plans")} <ArrowRight size={15} /></button>
        <button onClick={study}>{tx("Compare crews")} <UsersRound size={15} /></button>
      </div>
    </div>
  )
}

function App() {
  const [region, setRegion] = useState(entry.region)
  const [view,setView]=useState<View>(entry.view)
  const [hi,setHindi]=useState(()=>{try{return localStorage.getItem('relink.lang')==='hi'}catch{return false}})
  const [night,darken]=useState(()=>{try{return localStorage.getItem('relink.theme')==='dark'}catch{return false}})
  const tr=(v:string)=>translate(v,hi),tx=tr
  useEffect(()=>{
    document.documentElement.lang=hi?'hi':'en'
    document.documentElement.dataset.theme=night?'dark':'light'
    try{
      localStorage.setItem('relink.lang',hi?'hi':'en')
      localStorage.setItem('relink.theme',night?'dark':'light')
    }catch{ /* Some offline contexts disallow storage. */ }
  },[hi,night])
  const [layer, setLayer] = useState(()=>entry.view==='Simulator'?requestedLayer(entry.region):0)
  const geographic = ['pune', 'kalpa'].includes(maps[region].id)
  const terrain = maps[region].id==='kalpa' && layer===2
  const View = terrain ? Terrain : geographic && layer!==1 ? StreetMap : MapView
  const n = maps[region]
  const winterDrill = n.preset === 'snow'
  const [cfg, setCfg] = useState(entry.cfg)
  const [field, setField] = useState<Settings | null>(null)
  const fieldSettings = useMemo(() => field ?? defaults(n, cfg), [n, cfg, field])
  const [strategy, changeStrategy] = useState(0)
  const [t, seek] = useState(0)
  const [playing, play] = useState(false)
  const [speed, speedTo] = useState(1)
  const [guided,guide]=useState<Session>()
  const [routeRevision,refresh]=useState(0)
  const [place, setPlace] = useState(entry.place)
  const [editor, setEditor]=useState<Modal>(null)
  const modal=editor??(view==='Home'||view==='Simulator'||view==='Presentation'?null:view)
  const showSimulator=view==='Simulator'
  const home=view==='Home'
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
    if(id===null) {
      if(editor) setEditor(null)
      else navigate('Simulator',area(n))
    } else if(id==='Build my plan'||id==='Edit scenario') setEditor(id)
    else navigate(id)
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
    setLayer(0)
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
  function navigate(target:View,locationName=place,tab='',session?:Session) {
    guide(session)
    play(false);setMenuOpen(false);setEditor(null);setFocus(false);setPlace(locationName)
    if(expanded) closeMap()
    const hash=href(target,n,cfg,locationName)+(tab?'&from=lab':'')+(tab?'&tab='+tab:'')
    if(location.hash!==hash) history.pushState(null,'',hash)
    setView(target)
    window.scrollTo(0,0)
  }
  useEffect(()=>{
    function restore(){
      const next=readRoute(location.hash,maps)
      if(next.view==='Simulator')setLayer(requestedLayer(next.region))
      guide(undefined);refresh(k=>k+1);setView(next.view);setPlace(next.place);setEditor(null);setMenuOpen(false)
      setFocus(false);play(false)
      if(next.region!==region||JSON.stringify(next.cfg)!==JSON.stringify(cfg)){
        setRegion(next.region);update(next.cfg,true);changeStrategy(0);select(0)
      }
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange',restore)
    return ()=>window.removeEventListener('hashchange',restore)
  },[region,cfg])
  useEffect(()=>{
    const fieldTab=new URLSearchParams(location.hash.split('?')[1]).get('tab')
    const tab=view==='Operations'?location.hash.match(/&tab=(Compare|Files|Risk)$/)?.[0]:
      view==='Validation'&&(fieldTab==='records'||fieldTab==='orders')?'&tab='+fieldTab:''
    const url=href(view,n,cfg,place)+(view==='Operations'&&location.hash.includes('&from=lab')?'&from=lab':'')+(tab??'')+(view==='Simulator'&&terrain?'&map=terrain':'')
    if(location.hash!==url) history.replaceState(null,'',url)
    document.title='ReLink · '+(home?(hi?'सड़क बहाली':'Road recovery'):tr(view))+' · '+n.name
  },[view,n,cfg,place,hi,terrain])
  function scrollToMap() {
    document.getElementById('recovery-map')?.scrollIntoView({ block: 'start' })
  }
  const recovery = { n, plan, t, site, jump, select }
  if(view==='Presentation') return <Hindi.Provider value={hi}>
    <Presentation n={winter} exit={()=>navigate('Home')} run={()=>{
      reset(maps.indexOf(winter))
      setLayer(2)
      navigate('Simulator','Kalpa')
    }}/>
  </Hindi.Provider>
  return (
    <Hindi.Provider value={hi}>
    <div data-view={view} className={focus ? 'focus-mode' : 'dashboard'}>
      <header>
        <div className="wrap nav" onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false)
        }}>
          <button className="word" onClick={()=>navigate('Home',['Nako','Chitkul'].includes(place)?place:area(n))} aria-label="ReLink"><Brand /></button>
          <button className="menu-button" aria-controls="main-menu" aria-expanded={menuOpen}
            aria-label={tr(menuOpen ? 'Close menu' : 'Open menu')} ref={menuButton}
            onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
          <nav id="main-menu" aria-label={tr('Main')} className={menuOpen ? 'is-open' : ''}
            onClick={() => setMenuOpen(false)}>
            {([['Simulator','Simulator'],['Operations','Operations'],['Live drill','Live drill'],['Compare plans','Compare'],
              ['Experiments','Research lab'],['How it works','Methodology']] as const).map(([key,label])=>
              key==='Live drill' && !geographic?null:<button key={key}
              className={key===view||((view==='History'||view==='Validation')&&key==='Experiments')?'active':''} aria-current={key===view?'page':undefined}
              onClick={()=>navigate(key,key==='Simulator'||key==='Live drill'?area(n):place)}>{tr(label)}</button>)}
          </nav>
          <div className="preferences">
            <button lang={hi?'en':'hi'} onClick={()=>setHindi(!hi)}>{hi?'English':'हिन्दी'}</button>
            <button onClick={()=>darken(!night)} aria-label={tr(night?'Light theme':'Dark theme')}>{night?<Sun/>:<Moon/>}</button>
          </div>
        </div>
      </header>

      {home && <Masthead present={()=>navigate('Presentation')} tour={()=>navigate('Guided exercise')} place={place} choose={setPlace} operations={() => open('Operations')} n={n} mask={cfg.mask} count={cfg.crews} scene={sceneId(n)} isolated={number(plan.timeline[0].isolated)}
        challenge={plan.jobs.length > 1 ? () => open('First road challenge') : undefined}
        change={(id) => {
          const next = maps.findIndex(m => sceneId(m) === id)
          if (next >= 0 && next !== region) reset(next)
        }}
        start={()=>navigate('Simulator',area(n))}
      />}
      {showSimulator && <main className="wrap" id="simulator">
        <h1 className="sr-title">{tr("Simulator")}</h1>
        <section className="row page-title">
          <div>
            <h2>
              {n.name} <span className="event-label">{tr(n.event)}</span>
            </h2>
            {geographic ? (
              <div className="audit-link">
                <button onClick={() => open('Street test')}><GitFork /> {tr('Street test')}</button>
                <button onClick={() => open('Route audit')}><Route /> {tr('Route audit')}</button>
              </div>
            ) : <p>{tx("Fictional network · Classroom simulation")}</p>}
          </div>
          <div className="tools">
            <button className="outline export-data" onClick={()=>download(n,cfg,plans,hi)}><Download/>{tr('Export CSV')}</button>
            {geographic && <button className="live-entry" onClick={()=>open('Live drill')}><Play/>{tr('Live drill')}</button>}
            <label className="outline pick scenario-picker">
              <SceneIcon />
              <span>{tr('Change scenario')}</span>
              <select
                aria-label={tr('Scenario')}
                value={region}
                onChange={(e) => reset(Number(e.target.value))}
              >
                {maps.map((v, i) => (
                  <option key={i} value={i}>
                    {v.name} · {tr(v.event)}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
            <button
              className="outline"
              title={tr('Reset scenario')}
              aria-label={tr('Reset scenario')}
              onClick={() => reset()}
            >
              <RotateCcw />
            </button>
            <button className="open-field" onClick={() => open('Field planner')}>
              <Truck /> {tr('Field planner')}
            </button>
            <button className="primary" onClick={() => open('Edit scenario')}>
              <SlidersHorizontal />
              {tr('Edit scenario')}
            </button>
          </div>
        </section>
        <section className="stats" aria-label={tr('Scenario metrics')}>
          <div>
            <div>
              {hi?'बंद सड़कें':'Blocked roads'}
              <b>
                {count} <small>/ {n.roads.length}</small>
              </b>
            </div>
          </div>
          <div>
            <div>
              {hi?'संपर्क से कटे लोग':'People isolated'}<b>{number(snap.isolated)}</b>
            </div>
          </div>
          <div>
            <div>
              {hi?'लंबे रास्ते पर लोग':'People on detours'}<b>{number(snap.detour)}</b>
            </div>
          </div>
          <div>
            <div>
              {hi?'शेष समय':winterDrill ? 'Clearing time left' : 'Repairs remaining'}
              <b>
                {Number((plan.finish - t).toFixed(2))} <small>h</small>
              </b>
            </div>
          </div>
        </section>

        <AccessMeter n={n} plan={plan} t={t} isolated={snap.isolated} status={tr(status)} />
        <div className="workspace" id="recovery-map">
          <section className={'card map-card' + (expanded ? ' expanded' : '')}>
            {expanded && (
              <div className="full-meta">
                <b>{n.name} {tx("· Simulation")}</b>
                <span>
                  {number(snap.isolated)} {tx("isolated ·")} {count} {tx("blocked")}
                </span>
              </div>
            )}
            <div className="row map-top">
              {geographic ? (
                <div className="views">
                  {(n.id==='kalpa'?['Street map', 'Diagram', '3D terrain']:['Street map','Diagram']).map((label, i) => (
                    <button
                      key={label}
                      aria-pressed={(layer===2 && !terrain?0:layer)===i}
                      onClick={() => {
                        if (expanded && i === 1) closeMap()
                        setLayer(i)
                      }}
                    >
                      {tr(label)}
                    </button>
                  ))}
                </div>
              ) : (
                <h2>{tx("Road network")}</h2>
              )}
              <div className="map-tools">
                <label className="pick trace">
                  <Route size={16} />
                  <select
                    aria-label={tr('Trace hospital route')}
                    value={site}
                    onChange={(e) => select(Number(e.target.value))}
                  >
                    <option value={0}>{tx("Trace route")}</option>
                    {n.nodes.slice(1).map((v, i) => (
                      <option key={i} value={i + 1}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} />
                </label>
                {geographic && layer!==1 && (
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
                {tx("Blocked")}
              </span>
              <span>
                <i className="sample open" />
                {tx("Open")}
              </span>
              <span>
                <i className="sample fixed" />
                {tr(winterDrill ? 'Cleared' : 'Repaired')}
              </span>
              <span>
                <i className="sample isolated" />
                {tx("Isolated")}
              </span>
              <span>
                <i className="sample slower" />
                {tx("Detour")}
              </span>
              <span>
                <i className="sample normal" />
                {tx("Connected")}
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
                title={tr('Previous repair')}
                disabled={!t}
                onClick={() => jump(plan.timeline.filter((s) => s.at < t).at(-1)?.at || 0)}
              >
                <StepBack />
              </button>
              <button
                title={tr('Next repair')}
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
                  aria-label={tr('Simulation hour')}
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
                title={tr('Change playback speed')}
                onClick={() => speedTo(speed === 4 ? 1 : speed * 2)}
              >
                {speed}×
              </button>
            </div>
          </section>

          <aside className="card plan">
            <div className="row">
              <h2>{tr(winterDrill ? 'Snow clearance' : 'Restoration plan')}</h2>
              <label className="pick crew">
                <select
                  aria-label={tr('Crews')}
                  value={crew}
                  onChange={(e) => update({ ...cfg, crews: Number(e.target.value) })}
                >
                  {[1, 2, 3].map((i) => (
                    <option key={i} value={i}>
                      {i} {hi?'दल':i === 1 ? 'crew' : 'crews'}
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
                  {tr(p.strategy)}
                </button>
              ))}
            </div>
            <div className="row total">
              <span>{tx("Isolation across plan")}</span>
              <span>
                <b>{number(plan.isolation)}</b> {tx("person-hours")}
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
                    ? '+' + number(v.restored) + tr(' reconnected')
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
                  {tx("All roads are open.")}
                  <br />
                  {tx("Select a road to simulate a closure.")}
                </div>
              )}
            </div>
            {plan.jobs.length > 0 && (
              <div className="plan-actions">
                <button className="outline plan-builder" onClick={() => open('Build my plan')}>
                  <ListOrdered />
                  {tr(order ? 'Edit my plan' : 'Build my plan')}
                </button>
                {plan.jobs.length > 1 && <button className="outline plan-builder" onClick={() => open('First road challenge')}>
                  <Flag /> {tx("Challenge")}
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
        <Models n={n} cfg={cfg} plans={plans} run={()=>navigate('Operations',area(n))}/>
        <footer>
          <span>{tx("Classroom simulation only · No live traffic or emergency data")}</span>
          <span>ReLink · PBL-2</span>
        </footer>
      </main>}
      {notice && (
        <div role="alert">
          {tr(notice)}
          <button title={tr('Dismiss')} onClick={() => tell('')}>
            <X />
          </button>
        </div>
      )}
      {modal && (
        <Surface title={modal} close={() => open(null)} label={tr(modal)}>
          {modal==='Guided exercise'?<Tour exit={()=>navigate('Home')} take={s=>navigate('Operations','Kalpa','',s)}/>:modal === 'Operations' ? (
            <Operations guided={guided} lab={()=>navigate('Experiments')} key={routeRevision} region={place} onRegion={setPlace} n={n} cfg={cfg} onSimulator={(common)=>{
              navigate('Simulator',area(n));update(common,true);changeStrategy(0);select(0)
            }}/>
          ) : modal === 'Validation' ? (
            <Validation back={()=>navigate('Experiments')}/>
          ) : modal === 'History' ? (
            <><button className="text" onClick={()=>navigate('Experiments')}>← {tr('Research lab')}</button><HistoryLab run={()=>navigate('Operations',area(n))}/></>
          ) : modal === 'Live drill' ? (
            <LiveDrill operations={()=>navigate('Operations',area(n))} n={n} cfg={cfg} original={plan} hour={t}/>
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
          ) : modal === 'Experiments' ? (<>
            <h2 className="lab-title">{tr('Research lab')}</h2>
            <div className="research-links">
              <button onClick={()=>navigate('Validation')}>{tr('Validation')}</button>
              <button onClick={()=>navigate('History')}>{hi?'हिमाचल की घटनाएँ':'Himachal history'}</button>
              <button onClick={()=>navigate('Operations',place,'Compare')}>{hi?'प्रतीक्षा की तुलना':'Fairness'}</button>
              <button onClick={()=>navigate('Operations',place,'Risk')}>{hi?'जोखिम विश्लेषण':'Uncertainty'}</button>
              <a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(recorded)} download="operations-results.csv">{tx("Operations CSV ↓")}</a>
              <a href={'data:text/csv;charset=utf-8,'+encodeURIComponent(stressStudy)} download="field-results.csv">{hi?'कठिन परिस्थितियाँ CSV':'Stress study CSV'} ↓</a>
            </div>
            <RecordedStudy/>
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
          </>) : modal === 'How it works' ? (
            <><Models n={n} cfg={cfg} plans={plans} run={()=>navigate('Operations',area(n))}/><Provenance/><Method /></>
          ) : (
            <Compare plans={plans} n={n} currentTime={t} replay={(policy, hour) => {
              open(null)
              changeStrategy(policy)
              jump(hour)
              requestAnimationFrame(scrollToMap)
            }} />
          )}
        </Surface>
      )}
    </div></Hindi.Provider>
  )
}
function RecordedStudy() {
  const tx=useCopy()
  const hi=useHindi()
  const [baseline,pick]=useRemember('research.baseline',readPref('baseline',4,1,11,true))
  useEffect(()=>savePref('baseline',baseline,true),[baseline])
  // The bundled study has a fixed schema with no embedded commas. User CSVs have separate validators.
  const results=useMemo(()=>{
    const [header,...lines]=recorded.trim().split(/\r?\n/)
    const names=header.split(',')
    return lines.map(line=>{
      const cells=line.split(',')
      return Object.fromEntries(names.map((name,i)=>[name,cells[i]]))
    })
  },[])
  const options=[...new Set(results.map(v=>v.policy))]
  const policy=options[baseline]??'Shortest repair'
  const reference=results.filter(row=>row.policy==='Least isolation')
  const counts=[0,0,0,0]
  for(const a of reference) {
    const b=results.find(v=>v.policy===policy && v.region===a.region && v.case===a.case)!
    const diff=Number(a.isolation_ph)-Number(b.isolation_ph)
    counts[a.feasible!=='true'||b.feasible!=='true'?3:diff<0?0:diff>0?2:1]++
  }
  const extent=(k:string,factor=1)=>{
    const data=reference.map(r=>Number(r[k])/factor)
    return Math.min(...data).toFixed(2)+'–'+Math.max(...data).toFixed(2)
  }
  return <details className="recorded">
    <summary>{hi?'कार्य योजना के परिणाम':'Operations benchmarks'} · {reference.length} {hi?'स्थितियाँ':'exercises'}</summary>
    <label>{hi?'न्यूनतम प्रतीक्षा की तुलना':'Compare least isolation with'}
      <select value={policy} onChange={e=>pick(options.indexOf(e.target.value))}>
        {options.slice(1).map(v=><option key={v} value={v}>{translate(v,hi)}</option>)}
      </select>
    </label>
    <p>{(hi?['कम','समान','अधिक','टकराव']:['Lower isolation','Equal','Higher','Constraint conflict']).map((k,i)=>k+' '+counts[i]).join(' · ')}</p>
    <p>{hi?'दर्ज खोज समय':'Recorded search'} {extent('search_ms')} {tx("ms ·")} {extent('rss_after_bytes',1048576)} MiB RSS.
      {hi?' यह पूरे प्रोग्राम की मेमोरी है।':' Memory covers the whole process after search. Both plans use the same inputs. A conflict on either side removes the pair from scoring. Reference search includes the comparison lists.'}</p>
  </details>
}
function Surface({title,label,children,close}:{title:NonNullable<Modal>;label:string;children:React.ReactNode;close:()=>void}){
  if(title==='Edit scenario'||title==='Build my plan') return <Dialog title={label} close={close}>{children}</Dialog>
  return <main className={'work-view '+paths[title]}>{title!=='History' && title!=='Validation' && <h1 className="sr-title">{label}</h1>}{children}</main>
}
createRoot(document.getElementById('root')!).render(<App />)
