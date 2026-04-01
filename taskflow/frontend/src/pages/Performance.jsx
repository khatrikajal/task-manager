import { useEffect, useState } from 'react'
import { BarChart2, TrendingUp, AlertCircle, CheckCircle, Clock } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

function StatBar({ label, value, max, color }) {
  const pct = max > 0 ? (value / max) * 100 : 0
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 5 }}>
        <span style={{ color: 'var(--text2)' }}>{label}</span>
        <span style={{ fontWeight: 700 }}>{value}</span>
      </div>
      <div style={{ height: 6, background: 'var(--border)', borderRadius: 6 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 6, transition: 'width 0.4s' }} />
      </div>
    </div>
  )
}

function PerfCard({ data, highlight }) {
  const rateColor = data.completion_rate >= 80 ? 'var(--green)' : data.completion_rate >= 50 ? 'var(--yellow)' : 'var(--red)'
  return (
    <div className="card" style={{ border: highlight ? '1px solid var(--accent)' : undefined }}>
      {highlight && <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>⭐ Your Performance</div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>{data.user_name}</div>
          <div style={{ color: 'var(--text3)', fontSize: '0.78rem' }}>{data.user_email}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: rateColor }}>{data.completion_rate}%</div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text3)' }}>completion rate</div>
        </div>
      </div>

      <StatBar label="Completed" value={data.completed_tasks} max={data.total_tasks} color="var(--green)" />
      <StatBar label="In Progress" value={data.in_progress_tasks} max={data.total_tasks} color="var(--blue)" />
      <StatBar label="Todo" value={data.todo_tasks} max={data.total_tasks} color="var(--text3)" />

      <div className="divider" style={{ margin: '12px 0' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{data.total_tasks}</div>
          <div style={{ color: 'var(--text3)', fontSize: '0.72rem' }}>Total</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--green)' }}>{data.completed_tasks}</div>
          <div style={{ color: 'var(--text3)', fontSize: '0.72rem' }}>Done</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--red)' }}>{data.overdue_tasks}</div>
          <div style={{ color: 'var(--text3)', fontSize: '0.72rem' }}>Overdue</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--accent)' }}>{data.on_time_rate}%</div>
          <div style={{ color: 'var(--text3)', fontSize: '0.72rem' }}>On Time</div>
        </div>
      </div>
    </div>
  )
}

export default function Performance() {
  const { user } = useAuth()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/performance/').then(r => setData(r.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-loader"><div className="spinner" style={{ width: 32, height: 32 }} /></div>

  const sorted = [...data].sort((a, b) => b.completion_rate - a.completion_rate)
  const topPerformer = sorted[0]
  const needsAttention = sorted.filter(d => d.completion_rate < 50 && d.total_tasks > 0)
  const totalCompleted = data.reduce((s, d) => s + d.completed_tasks, 0)
  const totalTasks = data.reduce((s, d) => s + d.total_tasks, 0)
  const totalOverdue = data.reduce((s, d) => s + d.overdue_tasks, 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Performance Reports</h1>
        <p style={{ color: 'var(--text2)', fontSize: '0.88rem', marginTop: 2 }}>Track productivity and task completion across your team</p>
      </div>

      {/* Summary Stats */}
      {data.length > 1 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14 }}>
          {[
            { icon: CheckCircle, label: 'Total Completed', value: totalCompleted, color: 'var(--green)' },
            { icon: BarChart2, label: 'Total Tasks', value: totalTasks, color: 'var(--accent)' },
            { icon: AlertCircle, label: 'Total Overdue', value: totalOverdue, color: 'var(--red)' },
            { icon: TrendingUp, label: 'Team Avg Rate', value: `${data.length > 0 ? Math.round(data.reduce((s, d) => s + d.completion_rate, 0) / data.length) : 0}%`, color: 'var(--blue)' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} color={color} />
              </div>
              <div>
                <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>{value}</div>
                <div style={{ color: 'var(--text3)', fontSize: '0.75rem' }}>{label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {needsAttention.length > 0 && user?.role !== 'employee' && (
        <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertCircle size={18} color="var(--red)" />
          <span style={{ fontSize: '0.88rem', color: 'var(--red)' }}>
            <strong>{needsAttention.length}</strong> team member{needsAttention.length > 1 ? 's' : ''} ({needsAttention.map(d => d.user_name).join(', ')}) have completion rate below 50% — consider a check-in
          </span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
        {sorted.map(d => (
          <PerfCard key={d.user_id} data={d} highlight={d.user_id === user?.id} />
        ))}
      </div>

      {data.length === 0 && (
        <div className="empty-state card"><BarChart2 size={40} /><p>No performance data yet. Tasks need to be assigned and worked on first.</p></div>
      )}
    </div>
  )
}
