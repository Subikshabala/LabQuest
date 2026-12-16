import { Link } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, Award, Check, CheckCircle2, Clock3,
  RotateCcw, Target, TrendingUp, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

function scoreMessage(score) {
  if (score >= 85) return { title: 'Excellent troubleshooting!', description: 'You followed the evidence and made strong diagnostic decisions.' }
  if (score >= 60) return { title: 'Good work, keep building!', description: 'You found some useful clues. Review the explanation to sharpen your process.' }
  return { title: 'A good first attempt.', description: 'Every challenge is a chance to learn. Review the evidence and try again.' }
}

function chartData(results) {
  return results.slice(-6).map((result, index) => ({
    attempt: `Try ${Math.max(1, results.length - Math.min(results.length, 6) + index + 1)}`,
    score: result.score,
  }))
}

export default function ResultsPage({ result, results, storage }) {
  if (!result) {
    return <div className="inner-page empty-results"><div className="empty-results-icon"><Target size={23} /></div><div className="eyebrow">YOUR PROGRESS</div><h1>Your first result is waiting.</h1><p>Complete the database troubleshooting scenario to see your score, insights, and learning progress here.</p><Link className="button button-primary" to="/labs/database">Explore the database lab<ArrowRight size={16} /></Link></div>
  }

  const message = scoreMessage(result.score)
  const data = chartData(results)
  return (
    <div className="inner-page results-page">
      <Link to="/labs" className="back-link"><ArrowLeft size={15} />Explore labs</Link>
      <div className="results-intro"><div><div className="eyebrow"><Award size={14} />SIMULATION COMPLETE</div><h1>{message.title}</h1><p>{message.description}</p></div><Link to="/simulation" className="button button-primary"><RotateCcw size={15} />Retry simulation</Link></div>
      <section className="result-score-card">
        <div className="score-gauge" style={{ '--score-angle': `${result.score * 3.6}deg` }}><div className="score-gauge-inner"><strong>{result.score}</strong><span>out of 100</span></div></div>
        <div className="score-detail"><div className="eyebrow">YOUR PERFORMANCE</div><h2>{result.score >= 85 ? 'A sharp diagnosis.' : 'Progress in every attempt.'}</h2><p>{result.correctDiagnosis ? 'You identified the expired application credentials as the root cause.' : 'The root cause was expired application credentials. Review the explanation and give it another try.'}</p><div className="score-meta"><span><Clock3 size={14} />Completed just now</span><span><Target size={14} />Database troubleshooting</span></div></div>
        <div className="score-stamp"><TrendingUp size={18} /><span>Attempt {results.length}</span></div>
      </section>
      <section className="decision-summary">
        <article className="decision-card"><div className="decision-icon correct"><Check size={18} /></div><div><span>Correct decisions</span><strong>{result.correctDecisions}</strong></div><small>Evidence-based steps</small></article>
        <article className="decision-card"><div className="decision-icon incorrect"><X size={18} /></div><div><span>Incorrect decisions</span><strong>{result.incorrectDecisions}</strong></div><small>Missed or risky steps</small></article>
        <article className="decision-card"><div className="decision-icon accuracy"><Target size={18} /></div><div><span>Diagnosis</span><strong className="diagnosis-status">{result.correctDiagnosis ? 'Correct' : 'Review needed'}</strong></div><small>Expired application credentials</small></article>
      </section>
      <section className="explanation-card"><div className="explanation-title"><div className="explanation-icon"><CheckCircle2 size={18} /></div><div><div className="eyebrow">THE ROOT CAUSE</div><h2>Expired database credentials</h2></div></div><p>{result.explanation}</p><div className="explanation-takeaway"><strong>Key takeaway</strong><span>Start with low-risk checks. Verify the server and network before changing a healthy service.</span></div></section>
      <section className="performance-card"><div className="performance-heading"><div><div className="eyebrow">YOUR LEARNING JOURNEY</div><h2>Performance over time</h2></div><span className="attempt-count">{results.length} {results.length === 1 ? 'attempt' : 'attempts'}</span></div>{results.length < 2 ? <div className="chart-empty"><span><TrendingUp size={18} /></span><p>Your next attempt will appear here. Keep practicing to see your progress over time.</p></div> : <div className="performance-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}><defs><linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7867e5" stopOpacity={0.2} /><stop offset="90%" stopColor="#7867e5" stopOpacity={0.01} /></linearGradient></defs><CartesianGrid stroke="#eeeef3" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="attempt" tick={{ fontSize: 10, fill: '#969bab' }} axisLine={false} tickLine={false} /><YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#969bab' }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #eeeef3', fontSize: 11 }} formatter={(value) => [`${value}%`, 'Score']} /><Area type="monotone" dataKey="score" stroke="#7665df" strokeWidth={2.5} fill="url(#scoreFill)" dot={{ fill: '#7665df', r: 4, strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 5 }} /></AreaChart></ResponsiveContainer></div>}</section>
      <div className="results-footer"><span><CheckCircle2 size={14} />{storage === 'local' ? 'Saved only in this browser; MongoDB is unavailable.' : storage === 'mongodb' ? 'Your result is saved in MongoDB.' : 'This result could not be saved and will be lost when you leave or refresh.'}</span><Link to="/labs">Explore more labs<ArrowRight size={14} /></Link></div>
    </div>
  )
}
