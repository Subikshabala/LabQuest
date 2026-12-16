import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen,
  BrainCircuit, Check, ChevronDown, CircleHelp, Clock3, Code2, Command,
  Database, Flame, LayoutDashboard, LockKeyhole, Menu, Network, Search,
  Settings2, ShieldCheck, Sparkles, TerminalSquare, X,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { fetchProgress, fetchScenarios } from './data/api'
import { readProgress, saveProgress } from './data/progress'
import { scenario as fallbackScenario } from './data/scenario'
import './App.css'

const SimulationPage = lazy(() => import('./components/SimulationPage'))
const ResultsPage = lazy(() => import('./components/ResultsPage'))

const labs = [
  { title: 'Database Lab', description: 'Diagnose connection issues and restore database services.', icon: Database, tone: 'violet', level: 'Intermediate', duration: '5 min', available: true, category: 'DATABASES' },
  { title: 'Networking Lab', description: 'Trace traffic, inspect routes, and solve network outages.', icon: Network, tone: 'blue', level: 'Coming soon', duration: '—', available: false, category: 'NETWORKING' },
  { title: 'Operating Systems Lab', description: 'Explore processes, permissions, and system resources.', icon: TerminalSquare, tone: 'orange', level: 'Coming soon', duration: '—', available: false, category: 'SYSTEMS' },
  { title: 'Debugging Lab', description: 'Track down elusive bugs in realistic code scenarios.', icon: Code2, tone: 'green', level: 'Coming soon', duration: '—', available: false, category: 'DEBUGGING' },
]

function PageFrame({ progress, onComplete, scenario, loading, notice, storage }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const titles = { '/': 'Overview', '/labs': 'Explore labs', '/labs/database': 'Database lab', '/simulation': 'Simulation', '/results': 'Your results' }
  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <Link to="/" className="brand" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><Command size={19} strokeWidth={2.5} /></span>
          <span>labquest<span className="brand-period">.</span></span>
        </Link>
        <div className="workspace-switch"><span className="workspace-avatar">S</span><span className="workspace-name">Student workspace<small>Personal learning</small></span><ChevronDown size={15} /></div>
        <div className="nav-label">LEARN</div>
        <nav className="side-nav">
          <NavLink to="/" end onClick={() => setMenuOpen(false)}><LayoutDashboard size={18} />Dashboard</NavLink>
          <NavLink to="/labs" onClick={() => setMenuOpen(false)}><BookOpen size={18} />Explore labs<span className="nav-count">4</span></NavLink>
        </nav>
        <div className="nav-label nav-label-spaced">YOUR WORK</div>
        <nav className="side-nav">
          <NavLink to="/results" onClick={() => setMenuOpen(false)}><Activity size={18} />My progress</NavLink>
          <a href="#saved" onClick={(event) => event.preventDefault()}><Sparkles size={18} />Saved for later</a>
        </nav>
        <div className="sidebar-bottom">
          <div className="streak-card"><div className="streak-icon"><Flame size={18} /></div><div><strong>{progress.results.length ? 'Keep it going!' : 'Your streak starts here'}</strong><p>{progress.results.length ? `${getStreak(progress.results)}-day learning streak` : 'Complete a lab to begin'}</p><div className="streak-days"><span className={progress.results.length ? 'done' : ''}>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div></div></div>
          <a href="#help" className="help-link" onClick={(event) => event.preventDefault()}><CircleHelp size={17} />Help & support</a>
          <div className="profile"><div className="profile-avatar">SC</div><div><strong>Student</strong><small>Free plan</small></div><Settings2 size={17} className="profile-settings" /></div>
        </div>
      </aside>
      {menuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <div className="main-column">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{titles[location.pathname] || 'LabQuest'}</strong></div>
          <div className="topbar-actions"><button className="search-trigger" aria-label="Search labs"><Search size={16} /><span>Search anything...</span><kbd>⌘ K</kbd></button><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button><div className="topbar-divider" /><div className="profile-avatar top-avatar">SC</div></div>
        </header>
        <main className="page-content">{notice && <div className="api-notice" role="status">{notice}</div>}<Suspense fallback={<div className="route-loading">Loading your lab…</div>}><Routes><Route path="/" element={<Dashboard progress={progress} loading={loading} />} /><Route path="/labs" element={<LabsPage scenario={scenario} />} /><Route path="/labs/database" element={<DatabaseLab scenario={scenario} />} /><Route path="/simulation" element={<SimulationPage scenario={scenario} onComplete={onComplete} />} /><Route path="/results" element={<ResultsPage result={progress.results.at(-1)} results={progress.results} storage={storage} />} /><Route path="*" element={<Dashboard progress={progress} loading={loading} />} /></Routes></Suspense></main>
      </div>
    </div>
  )
}

function Eyebrow({ children, icon: Icon }) {
  return <div className="eyebrow">{Icon && <Icon size={14} />}{children}</div>
}

function SectionHeading({ title, link, to = '/labs', subtitle }) {
  return <div className="section-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{link && <Link className="text-link" to={to}>{link}<ArrowRight size={15} /></Link>}</div>
}

function getStreak(results) {
  if (!results.length) return 0
  const days = new Set(results.map((result) => new Date(result.completedAt).toDateString()))
  let cursor = new Date()
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(cursor.toDateString())) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

function Dashboard({ progress, loading }) {
  const scores = progress.results.map((result) => result.score)
  const average = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0
  const streak = getStreak(progress.results)
  return (
    <div className="dashboard-page">
      <div className="welcome-row"><div><Eyebrow icon={Sparkles}>YOUR LEARNING SPACE</Eyebrow><h1>Welcome back, Student <span className="wave">✦</span></h1><p className="welcome-copy">A little progress each day adds up to big results. Ready to dive in?</p></div><div className="welcome-date"><span className="date-dot" />{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date())}</div></div>
      {loading && <div className="progress-loading"><span className="loading-spinner" />Loading your saved progress…</div>}
      <section className="stats-grid" aria-label="Learning statistics">
        <StatCard label="Labs completed" value={progress.results.length ? '1' : '0'} change={progress.results.length ? 'Database lab' : 'Your first lab is ready'} icon={BookOpen} tone="violet" />
        <StatCard label="Scenarios solved" value={String(progress.results.length)} change={progress.results.length ? `${progress.results.length} completed attempt${progress.results.length === 1 ? '' : 's'}` : 'Try your first scenario'} icon={BrainCircuit} tone="blue" />
        <StatCard label="Average score" value={`${average}%`} change={scores.length ? `Across ${scores.length} attempt${scores.length === 1 ? '' : 's'}` : 'No scores yet'} icon={Activity} tone="green" />
        <StatCard label="Learning streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} change={streak ? 'Keep your momentum going' : 'Complete a lab to begin'} icon={Flame} tone="orange" />
      </section>
      <section className="continue-card">
        <div className="continue-content"><Eyebrow icon={Sparkles}>PICK UP WHERE YOU LEFT OFF</Eyebrow><h2>Every expert was once a beginner.</h2><p>Get hands-on with real-world challenges and build skills that stick.</p><Link className="button button-light" to="/labs/database">Continue learning<ArrowRight size={16} /></Link><div className="continue-meta"><span><Clock3 size={14} />5 min</span><span><span className="meta-dot" />Intermediate</span></div></div>
        <div className="continue-visual" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="visual-glow" /><div className="visual-core"><Database size={37} strokeWidth={1.5} /></div><div className="float-chip chip-one"><span className="chip-pulse" /> PostgreSQL</div><div className="float-chip chip-two"><ShieldCheck size={14} /> System online</div><div className="float-chip chip-three"><span className="chip-dot" /> Connection stable</div><div className="visual-spark spark-one">✦</div><div className="visual-spark spark-two">✧</div></div>
      </section>
      <section className="labs-section">
        <SectionHeading title="Explore your labs" subtitle="Choose a lab and put your knowledge into practice." link="View all labs" />
        <div className="lab-card-grid">{labs.slice(0, 3).map((lab) => <LabCard key={lab.title} lab={lab} />)}</div>
      </section>
      <section className="activity-section">
        <SectionHeading title="Recent activity" link="View all" to="/results" />
        <div className="activity-card">{progress.results.length ? progress.results.slice(-3).reverse().map((result, index) => <ActivityRow key={`${result.completedAt}-${index}`} icon={Database} tone="violet" title="Database Connection Failure" detail="Completed scenario · Database lab" when={new Date(result.completedAt).toLocaleDateString()} score={`${result.score}%`} />) : <div className="activity-empty"><Clock3 size={17} /><span>Your completed simulations will show up here.</span><Link to="/labs/database">Start your first lab<ArrowRight size={14} /></Link></div>}</div>
      </section>
    </div>
  )
}

function StatCard({ label, value, change, icon: Icon, tone, trend }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18} /></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className={`stat-change ${trend ? 'positive' : ''}`}>{trend && <ArrowUpRight size={14} />}{change}</div></article>
}

function LabCard({ lab }) {
  const Icon = lab.icon
  return <article className={`lab-card ${!lab.available ? 'unavailable' : ''}`}><div className="lab-card-top"><div className={`lab-icon ${lab.tone}`}><Icon size={20} /></div>{lab.available ? <span className="available-pill"><span />Available</span> : <span className="soon-pill"><LockKeyhole size={12} />Coming soon</span>}</div><div className="lab-category">{lab.category}</div><h3>{lab.title}</h3><p className="lab-description">{lab.description}</p><div className="lab-card-footer"><span><Clock3 size={14} />{lab.duration}</span>{lab.available && <span className="lab-level">{lab.level}</span>}</div>{lab.available && <Link to="/labs/database" className="card-link" aria-label={`Open ${lab.title}`}><ArrowRight size={17} /></Link>}</article>
}

function ActivityRow({ icon: Icon, tone, title, detail, when, score }) {
  return <div className="activity-row"><div className={`activity-icon ${tone}`}><Icon size={17} /></div><div className="activity-description"><strong>{title}</strong><span>{detail}</span></div><span className="activity-when">{when}</span><span className="activity-score"><Check size={14} />{score}</span><ArrowRight className="activity-arrow" size={16} /></div>
}

function LabsPage({ scenario }) {
  const availableLabs = labs.map((lab) => lab.category === 'DATABASES' ? { ...lab, title: scenario.title, description: scenario.description, duration: scenario.duration } : lab)
  return <div className="inner-page"><div className="page-intro"><Eyebrow icon={BookOpen}>PRACTICE MAKES PROGRESS</Eyebrow><h1>Explore labs</h1><p>Build real-world computer science skills, one hands-on challenge at a time.</p></div><div className="lab-filters"><button className="filter-button active">All labs <span>4</span></button><button className="filter-button">Available <span>1</span></button><button className="filter-button">Coming soon <span>3</span></button><div className="filter-sort">Sort by <strong>Recommended</strong><ChevronDown size={15} /></div></div><div className="labs-page-grid">{availableLabs.map((lab) => <LabCard key={lab.title} lab={lab} />)}</div><div className="coming-banner"><div className="coming-banner-icon"><Sparkles size={19} /></div><div><strong>More ways to learn are on the way</strong><p>We're building fresh challenges for you. Check back soon!</p></div><ArrowDownRight size={17} className="coming-arrow" /></div></div>
}

function DatabaseLab({ scenario }) {
  if (!scenario) return <div className="route-loading">Loading scenario…</div>
  return <div className="inner-page"><Link to="/labs" className="back-link"><ArrowRight size={15} />All labs</Link><div className="scenario-hero"><div className="scenario-icon"><Database size={27} /></div><Eyebrow icon={Sparkles}>DATABASE LAB · SCENARIO 01</Eyebrow><h1>{scenario.title}</h1><p>{scenario.description}</p><div className="scenario-details"><span><span className="difficulty-dot" />{scenario.difficulty}</span><span><Clock3 size={15} />{scenario.duration}</span><span><BrainCircuit size={15} />{scenario.diagnosticActions.length} diagnostic steps</span></div><Link to="/simulation" className="button button-primary">Start simulation<ArrowRight size={16} /></Link></div><div className="scenario-lower"><article className="scenario-info-card"><div className="scenario-info-icon"><Search size={18} /></div><div><h3>Your mission</h3><p>Investigate the outage by running targeted diagnostics. Read the system output carefully, connect the evidence, and choose the right actions to restore service.</p></div></article><article className="scenario-info-card"><div className="scenario-info-icon goals"><ShieldCheck size={18} /></div><div><h3>What you'll practice</h3><ul><li>Reading database connection logs</li><li>Identifying root causes systematically</li><li>Choosing the safest recovery steps</li></ul></div></article></div></div>
}

function App() {
  const [progress, setProgress] = useState({ results: [] })
  const [scenario, setScenario] = useState(fallbackScenario)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [storage, setStorage] = useState('loading')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const response = await fetchScenarios()
        if (active && response.scenarios[0]) setScenario(response.scenarios[0])
        if (active && response.storage === 'local') setStorage('local')
        if (active && response.warning) setNotice(response.warning)
      } catch (error) {
        if (active) setNotice(error.message)
      }

      try {
        const remote = await fetchProgress()
        if (active) {
          setProgress({ results: remote.results })
          setStorage('mongodb')
        }
      } catch (error) {
        if (error.code === 'DATABASE_UNAVAILABLE' || error.code === 'API_UNAVAILABLE') {
          try {
            const local = readProgress()
            if (active) {
              setProgress(local)
              setStorage('local')
              setNotice(
                error.code === 'DATABASE_UNAVAILABLE'
                  ? 'MongoDB is unavailable. The lab and server-side evaluation remain available; progress is saved only in this browser.'
                  : error.message,
              )
            }
          } catch (storageError) {
            if (active) setNotice(`Progress could not be loaded or saved locally: ${storageError.message}`)
          }
        } else if (active) {
          setNotice(error.message)
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [])

  function handleComplete(result, persistence) {
    const updated = { results: [...progress.results, result] }
    let resultStorage = persistence
    if (persistence === 'local') {
      try {
        saveProgress(updated)
        setNotice('MongoDB is unavailable. This result is saved only in this browser.')
      } catch (error) {
        setNotice(`The result was evaluated, but could not be saved locally: ${error.message}`)
        resultStorage = 'memory'
      }
    } else {
      setNotice('')
    }
    setProgress(updated)
    setStorage(resultStorage)
  }
  return <BrowserRouter><PageFrame progress={progress} onComplete={handleComplete} scenario={scenario} loading={loading} notice={notice} storage={storage} /></BrowserRouter>
}

export default App
