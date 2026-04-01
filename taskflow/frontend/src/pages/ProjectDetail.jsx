import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Plus, UserPlus, Trash2, Crown, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const statusColors = { todo: 'badge-gray', in_progress: 'badge-blue', review: 'badge-yellow', done: 'badge-green' }
const statusLabels = { todo: 'To Do', in_progress: 'In Progress', review: 'In Review', done: 'Done' }
const priorityColors = { low: 'badge-green', medium: 'badge-yellow', high: 'badge-red' }

function TaskModal({ projectId, members, onClose, onSaved }) {
  const [form, setForm] = useState({ title: '', description: '', project_id: projectId, assigned_to: '', priority: 'medium', deadline: '' })
  const [loading, setLoading] = useState(false)
  const handle = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = { ...form, project_id: projectId, assigned_to: form.assigned_to ? parseInt(form.assigned_to) : null, deadline: form.deadline ? new Date(form.deadline).toISOString() : null }
      await api.post('/tasks/', payload)
      toast.success('Task created!')
      onSaved()
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2 className="modal-title">Create Task</h2>
        <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><label className="label">Task Title *</label><input className="input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="What needs to be done?" /></div>
          <div><label className="label">Description</label><textarea className="input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} style={{ resize: 'vertical' }} placeholder="Details..." /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div><label className="label">Assign To</label>
              <select className="input" value={form.assigned_to} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))}>
                <option value="">Unassigned (pool)</option>
                {members.map(m => <option key={m.user_id} value={m.user_id}>{m.user.name}</option>)}
              </select>
            </div>
            <div><label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </select>
            </div>
          </div>
          <div><label className="label">Deadline</label><input className="input" type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} /></div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? <div className="spinner" /> : 'Create Task'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddMemberModal({ projectId, onClose, onSaved }) {
  const [users, setUsers] = useState([])
  const [userId, setUserId] = useState('')
  const [role, setRole] = useState('member')
  const [loading, setLoading] = useState(false)
  useEffect(() => { api.get('/auth/users').then(r => setUsers(r.data)) }, [])
  const handle = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post(`/projects/${projectId}/members`, { user_id: parseInt(userId), role })
      toast.success('Member added!')
      onSaved()
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed') }
    finally { setLoading(false) }
  }
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 360 }}>
        <h2 className="modal-title">Add Member</h2>
        <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><label className="label">Select User</label>
            <select className="input" value={userId} onChange={e => setUserId(e.target.value)} required>
              <option value="">Choose a user...</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
            </select>
          </div>
          <div><label className="label">Project Role</label>
            <select className="input" value={role} onChange={e => setRole(e.target.value)}>
              <option value="member">Member</option><option value="lead">Team Lead</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? <div className="spinner" /> : 'Add Member'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function ProjectDetail() {
  const { id } = useParams()
  const { isManager, user: currentUser } = useAuth()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [taskModal, setTaskModal] = useState(false)
  const [memberModal, setMemberModal] = useState(false)
  const [tab, setTab] = useState('tasks')

  const load = async () => {
    const [p, t] = await Promise.all([api.get(`/projects/${id}`), api.get(`/tasks/?project_id=${id}`)])
    setProject(p.data)
    setTasks(t.data)
    setLoading(false)
  }
  useEffect(() => { load() }, [id])

  const canCreateTask = currentUser?.role !== 'employee'
  const isLead = project?.members?.find(m => m.user_id === currentUser?.id && m.role === 'lead')

  if (loading) return <div className="page-loader"><div className="spinner" style={{ width: 32, height: 32 }} /></div>
  if (!project) return <div className="empty-state">Project not found</div>

  const pct = project.task_count > 0 ? Math.round(project.completed_task_count / project.task_count * 100) : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <Link to="/projects" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text2)', textDecoration: 'none', fontSize: '0.85rem', marginBottom: 12 }}>
          <ArrowLeft size={14} /> All Projects
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{project.name}</h1>
            {project.description && <p style={{ color: 'var(--text2)', marginTop: 4, fontSize: '0.88rem' }}>{project.description}</p>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {isManager && <button className="btn btn-secondary btn-sm" onClick={() => setMemberModal(true)}><UserPlus size={14} /> Add Member</button>}
            {canCreateTask && <button className="btn btn-primary btn-sm" onClick={() => setTaskModal(true)}><Plus size={14} /> Add Task</button>}
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ color: 'var(--text2)', fontSize: '0.85rem' }}>{project.completed_task_count} of {project.task_count} tasks completed</span>
          <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{pct}%</span>
        </div>
        <div style={{ height: 8, background: 'var(--border)', borderRadius: 8 }}>
          <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent), var(--accent2))', borderRadius: 8, transition: 'width 0.4s' }} />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {['tasks', 'members'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px 16px', fontFamily: 'var(--font)', fontWeight: 600, fontSize: '0.88rem', color: tab === t ? 'var(--accent)' : 'var(--text2)', borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent', textTransform: 'capitalize', transition: 'color 0.15s' }}>
            {t} {t === 'tasks' ? `(${tasks.length})` : `(${project.members.length})`}
          </button>
        ))}
      </div>

      {/* Tasks Tab */}
      {tab === 'tasks' && (
        tasks.length === 0 ? <div className="empty-state card"><p>No tasks yet. {canCreateTask && 'Create the first task!'}</p></div> :
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tasks.map(t => (
            <TaskCard key={t.id} task={t} onUpdated={load} currentUser={currentUser} />
          ))}
        </div>
      )}

      {/* Members Tab */}
      {tab === 'members' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
          {project.members.map(m => (
            <div key={m.id} className="card" style={{ padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'white' }}>{m.user.name.charAt(0)}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{m.user.name}</div>
                  <div style={{ color: 'var(--text3)', fontSize: '0.75rem' }}>{m.user.role.replace('_', ' ')}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {m.role === 'lead' ? <span style={{ color: 'var(--yellow)', display: 'flex' }}><Crown size={14} /></span> : <User size={14} color="var(--text3)" />}
                {isManager && <button className="btn btn-danger btn-sm" style={{ padding: '4px 8px' }} onClick={async () => { await api.delete(`/projects/${id}/members/${m.user_id}`); toast.success('Removed'); load() }}><Trash2 size={12} /></button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {taskModal && <TaskModal projectId={parseInt(id)} members={project.members} onClose={() => setTaskModal(false)} onSaved={() => { setTaskModal(false); load() }} />}
      {memberModal && <AddMemberModal projectId={parseInt(id)} onClose={() => setMemberModal(false)} onSaved={() => { setMemberModal(false); load() }} />}
    </div>
  )
}

function TaskCard({ task, onUpdated, currentUser }) {
  const [updating, setUpdating] = useState(false)
  const canEdit = currentUser?.role !== 'employee' || task.assigned_to === currentUser.id
  const statuses = ['todo', 'in_progress', 'review', 'done']
  const statusLabels = { todo: 'To Do', in_progress: 'In Progress', review: 'In Review', done: 'Done' }

  const updateStatus = async status => {
    if (!canEdit) return
    setUpdating(true)
    try { await api.put(`/tasks/${task.id}`, { status }); onUpdated() }
    catch (err) { toast.error(err.response?.data?.detail || 'Failed') }
    finally { setUpdating(false) }
  }

  return (
    <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <div style={{ flex: 1, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span className={`badge ${priorityColors[task.priority]}`}>{task.priority}</span>
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{task.title}</span>
        </div>
        <div style={{ display: 'flex', gap: 12, fontSize: '0.77rem', color: 'var(--text3)' }}>
          {task.assignee && <span>👤 {task.assignee.name}</span>}
          {task.deadline && <span>📅 {format(new Date(task.deadline), 'MMM d')}</span>}
          {!task.assigned_to && <span style={{ color: 'var(--yellow)' }}>⚡ Unassigned</span>}
        </div>
      </div>
      <select disabled={!canEdit || updating} value={task.status}
        onChange={e => updateStatus(e.target.value)}
        style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontFamily: 'var(--font)', fontSize: '0.82rem', padding: '6px 10px', cursor: canEdit ? 'pointer' : 'default' }}>
        {statuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}
      </select>
    </div>
  )
}
