import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, Circle, Clock3,
  KeyRound, Network, RotateCw, Server, Terminal, TriangleAlert,
} from 'lucide-react'
import { evaluateAttempt } from '../data/api'

const diagnosisOptions = [
  { id: 'database-down', title: 'Database service is down', detail: 'The database process has stopped or is not accepting connections.' },
  { id: 'expired-credentials', title: 'Application credentials have expired', detail: 'The app can reach the database but is failing authentication.' },
  { id: 'network-issue', title: 'Network connectivity issue', detail: 'A routing, firewall, or host connectivity problem is blocking access.' },
  { id: 'connection-pool', title: 'Connection pool is exhausted', detail: 'The app has used all available connections and cannot open new ones.' },
]

const actionIcons = { server: Server, key: KeyRound, network: Network, refresh: RotateCw }

export default function SimulationPage({ onComplete, scenario }) {
  const navigate = useNavigate()
  const [logs, setLogs] = useState(scenario.initialLogs)
  const [completedActions, setCompletedActions] = useState([])
  const [selectedDiagnosis, setSelectedDiagnosis] = useState('')
  const [feedback, setFeedback] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function runAction(actionId) {
    if (completedActions.includes(actionId)) return
    const timestamp = new Date().toLocaleTimeString('en-GB', { hour12: false })
    const action = scenario.diagnosticActions.find((item) => item.id === actionId)
    if (!action) return
    setCompletedActions((current) => [...current, action.id])
    setFeedback((current) => ({ ...current, [action.id]: action.feedback }))
    setLogs((current) => [
      ...current,
      { time: `${timestamp}.000`, level: action.id === 'credentials' ? 'ERROR' : action.id === 'restart' ? 'WARN' : 'INFO', message: `diagnostic: ${action.result}` },
    ])
    setError('')
  }

  async function submitDiagnosis(event) {
    event.preventDefault()
    if (!selectedDiagnosis) {
      setError('Select the most likely root cause before submitting.')
      return
    }
    setSubmitting(true)
    try {
      const response = await evaluateAttempt({
        scenarioId: scenario.id,
        diagnosis: selectedDiagnosis,
        completedActions,
      })
      onComplete(response.result, response.storage)
      navigate('/results')
    } catch (requestError) {
      setError(
        requestError.code === 'API_UNAVAILABLE'
          ? 'The evaluation service is unavailable. Reconnect to LabQuest and try again; your diagnosis has not been submitted.'
          : requestError.message,
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="inner-page simulation-page">
      <Link to="/labs/database" className="back-link"><ArrowLeft size={15} />Database lab</Link>
      <div className="simulation-heading">
        <div><div className="eyebrow"><span className="live-dot" />LIVE SIMULATION · DATABASE LAB</div><h1>{scenario.title}</h1><p>{scenario.description}</p></div>
        <div className="simulation-timer"><Clock3 size={15} /><span>{scenario.duration}</span></div>
      </div>
      <div className="simulation-grid">
        <section className="simulation-panel diagnostic-panel">
          <div className="panel-heading"><div><h2>Run diagnostics</h2><p>Investigate the system to gather evidence.</p></div><span className="step-count">{completedActions.length}/4</span></div>
          <div className="diagnostic-list">
            {scenario.diagnosticActions.map((action) => {
              const Icon = actionIcons[action.icon]
              const done = completedActions.includes(action.id)
              return <article className={`diagnostic-action ${done ? 'action-complete' : ''}`} key={action.id}>
                <div className={`action-icon ${action.id}`}><Icon size={17} /></div>
                <div className="action-copy"><h3>{action.title}</h3><p>{action.detail}</p>{feedback[action.id] && <div className={`action-feedback ${action.id === 'restart' ? 'caution' : action.id === 'credentials' ? 'finding' : ''}`}><CheckCircle2 size={14} />{feedback[action.id]}</div>}</div>
                <button type="button" className={`run-action ${done ? 'ran' : ''}`} onClick={() => runAction(action.id)} disabled={done} aria-label={`${done ? 'Completed' : 'Run'} ${action.title}`}>{done ? <Check size={15} /> : <ArrowRight size={15} />}</button>
              </article>
            })}
          </div>
          <div className="logs-header"><div><Terminal size={15} /><strong>Diagnostic output</strong></div><span><i />STREAMING</span></div>
          <div className="terminal-window" aria-live="polite">
            <div className="terminal-top"><div><i /><i /><i /></div><span>labquest — system logs</span><span className="terminal-live">LIVE</span></div>
            <div className="terminal-lines">{logs.map((log, index) => <div className="terminal-line" key={`${log.time}-${index}`}><span className="log-time">{log.time}</span><span className={`log-level ${log.level.toLowerCase()}`}>{log.level}</span><span className="log-message">{log.message}</span></div>)}</div>
          </div>
        </section>
        <form className="simulation-panel diagnosis-panel" onSubmit={submitDiagnosis}>
          <div className="panel-heading"><div><h2>What’s the root cause?</h2><p>Use your findings to make a diagnosis.</p></div><div className="diagnosis-badge"><TriangleAlert size={14} /></div></div>
          <div className="diagnosis-options">{diagnosisOptions.map((option) => <label className={`diagnosis-option ${selectedDiagnosis === option.id ? 'selected' : ''}`} key={option.id}><input type="radio" name="diagnosis" value={option.id} checked={selectedDiagnosis === option.id} onChange={(event) => { setSelectedDiagnosis(event.target.value); setError('') }} /><span className="radio-mark">{selectedDiagnosis === option.id ? <Check size={11} /> : <Circle size={13} />}</span><span className="diagnosis-copy"><strong>{option.title}</strong><small>{option.detail}</small></span></label>)}</div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="diagnosis-hint"><span className="hint-mark">i</span><p>You can run as many diagnostics as you need before submitting your diagnosis.</p></div>
          <button type="submit" className="button button-primary submit-diagnosis" disabled={submitting}>{submitting ? 'Evaluating…' : 'Submit diagnosis'}{!submitting && <ArrowRight size={16} />}</button>
          <div className="privacy-note"><CheckCircle2 size={14} />Your progress is saved automatically</div>
        </form>
      </div>
    </div>
  )
}
