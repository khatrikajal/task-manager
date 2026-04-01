import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderKanban, CheckSquare, Clock, TrendingUp, ArrowRight, AlertCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import { format, isAfter } from 'date-fns'

const statusColors = { todo: 'badge-gray', in_progress: 'badge-blue', review: 'badge-yellow', done: 'badge-green' }
const statusLabels = { todo: 'To Do', in_progress: 'In Progress', review: 'In Review', done: 'Done' }
const priorityColors = { low: 'badge-green', medium: 'badge-yellow', high: 'badge-red' }

function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 48, height: 48, borderRadius: 12, background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{value}</div>
        <div style={{ color: 'var(--text2)', fontSize: '0.82rem' }}>{label}</div>
        {sub && <div style={{ color: 'var(--text3)', fontSize: '0.75rem', marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [perf, setPerf] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/projects/'),
      api.get('/tasks/my'),
      api.get('/performance/me')
    ]).then(([p, t, perf]) => {
      setProjects(p.data)
      setTasks(t.data)
      setPerf(perf.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-loader"><div className="spinner" style={{ width: 32, height: 32 }} /></div>

  const overdue = tasks.filter(t => t.deadline && isAfter(new Date(), new Date(t.deadline)) && t.status !== 'done')
  const today = tasks.filter(t => t.status !== 'done')
  const greet = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>{greet}, {user?.name?.split(' ')[0]} 👋</h1>
        <p style={{ color: 'var(--text2)', marginTop: 4 }}>{format(new Date(), 'EEEE, MMMM d, yyyy')} · Here's your workspace overview</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <StatCard icon={FolderKanban} label="Active Projects" value={projects.filter(p => p.status === 'active').length} color="var(--accent)" />
        <StatCard icon={CheckSquare} label="My Tasks" value={today.length} color="var(--blue)" sub="Pending" />
        <StatCard icon={AlertCircle} label="Overdue" value={overdue.length} color="var(--red)" />
        <StatCard icon={TrendingUp} label="Completion Rate" value={`${perf?.completion_rate ?? 0}%`} color="var(--green)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Recent Projects */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontWeight: 700, fontSize: '0.95rem' }}>Recent Projects</h3>
            <Link to="/projects" style={{ color: 'var(--accent)', textDecoration: 'none', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 4 }}>View all <ArrowRight size={12} /></Link>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state"><FolderKanban size={32} /><p>No projects yet</p></div>
          ) : (
            projects.slice(0, 4).map(p => (
              <Link to={`/projects/${p.id}`} key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderBottom: '1px solid var(--border)', textDecoration: 'none', color: 'inherit', transition: 'background 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{p.name}</div>
                  <div style={{ color: 'var(--text3)', fontSize: '0.77rem', marginTop: 2 }}>{p.completed_task_count}/{p.task_count} tasks</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: p.task_count > 0 ? 'var(--accent)' : 'var(--text3)' }}>
                    {p.task_count > 0 ? Math.round(p.completed_task_count / p.task_count * 100) : 0}%
                  </div>
                  <div style={{ width: 60, height: 4, background: 'var(--border)', borderRadius: 4, marginTop: 4 }}>
                    <div style={{ width: `${p.task_count > 0 ? Math.round(p.completed_task_count / p.task_count * 100) : 0}%`, height: '100%', background: 'var(--accent)', borderRadius: 4 }} />
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        {/* My Tasks */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontWeight: 700, fontSize: '0.95rem' }}>My Tasks</h3>
            <Link to="/tasks" style={{ color: 'var(--accent)', textDecoration: 'none', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 4 }}>View all <ArrowRight size={12} /></Link>
          </div>
          {tasks.length === 0 ? (
            <div className="empty-state"><CheckSquare size={32} /><p>No tasks assigned yet</p></div>
          ) : (
            tasks.slice(0, 5).map(t => {
              const isOverdue = t.deadline && isAfter(new Date(), new Date(t.deadline)) && t.status !== 'done'
              return (
                <div key={t.id} style={{ padding: '11px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontWeight: 500, fontSize: '0.87rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</div>
                    {t.deadline && <div style={{ fontSize: '0.75rem', color: isOverdue ? 'var(--red)' : 'var(--text3)', marginTop: 2 }}>
                      {isOverdue ? '⚠ Overdue' : `Due ${format(new Date(t.deadline), 'MMM d')}`}
                    </div>}
                  </div>
                  <span className={`badge ${statusColors[t.status]}`} style={{ flexShrink: 0 }}>{statusLabels[t.status]}</span>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
