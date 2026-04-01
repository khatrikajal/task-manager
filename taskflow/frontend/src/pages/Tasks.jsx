import { useEffect, useState } from 'react'
import { CheckSquare, Filter, Plus, Trash2, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'
import { format, isAfter, isToday, parseISO } from 'date-fns'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const statusColors = { todo: 'badge-gray', in_progress: 'badge-blue', review: 'badge-yellow', done: 'badge-green' }
const statusLabels = { todo: 'To Do', in_progress: 'In Progress', review: 'In Review', done: 'Done' }
const priorityColors = { low: 'badge-green', medium: 'badge-yellow', high: 'badge-red' }

function CreateTaskModal({ onClose, onSaved, isEmployee }) {
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', deadline: '' })
  const [loading, setLoading] = useState(false)

  const handle = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        title: form.title,
        description: form.description || null,
        priority: form.priority,
        deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
        // No project_id for personal tasks
      }
      await api.post('/tasks/', payload)
      toast.success('Task created!')
      onSaved()
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed to create task') }
    finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2 className="modal-title">{isEmployee ? 'Create Personal Task' : 'Create Task'}</h2>
        <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="label">Task Title *</label>
            <input className="input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="What needs to be done?" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} style={{ resize: 'vertical' }} placeholder="Add details..." />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="label">Deadline</label>
              <input className="input" type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} />
            </div>
          </div>
          {isEmployee && (
            <p style={{ fontSize: '0.8rem', color: 'var(--text3)', background: 'var(--bg3)', padding: '8px 12px', borderRadius: 8 }}>
              This is a personal task. It will be assigned to you automatically.
            </p>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <div className="spinner" /> : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Tasks() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [showModal, setShowModal] = useState(false)

  const load = () => api.get('/tasks/').then(r => setTasks(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const updateStatus = async (id, status) => {
    try { await api.put(`/tasks/${id}`, { status }); load() }
    catch (err) { toast.error(err.response?.data?.detail || 'Failed') }
  }

  const selfAssign = async id => {
    try { await api.post(`/tasks/${id}/self-assign`); toast.success('Task assigned to you!'); load() }
    catch (err) { toast.error(err.response?.data?.detail || 'Already assigned') }
  }

  const deleteTask = async id => {
    if (!confirm('Delete this task?')) return
    try { await api.delete(`/tasks/${id}`); toast.success('Task deleted'); load() }
    catch (err) { toast.error(err.response?.data?.detail || 'Cannot delete this task') }
  }

  const filtered = tasks.filter(t => {
    if (filter === 'all') return true
    if (filter === 'mine') return t.assigned_to === user?.id || t.created_by === user?.id
    if (filter === 'unassigned') return !t.assigned_to
    if (filter === 'overdue') return t.deadline && isAfter(new Date(), new Date(t.deadline)) && t.status !== 'done'
    if (filter === 'today') {
      const createdToday = t.created_at && isToday(parseISO(t.created_at))
      const dueToday = t.deadline && isToday(parseISO(t.deadline))
      return createdToday || dueToday
    }
    if (filter === 'personal') return !t.project_id
    return t.status === filter
  })

  const isEmployee = user?.role === 'employee'

  if (loading) return <div className="page-loader"><div className="spinner" style={{ width: 32, height: 32 }} /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Tasks</h1>
          <p style={{ color: 'var(--text2)', fontSize: '0.88rem', marginTop: 2 }}>{filtered.length} tasks</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Filter size={14} color="var(--text3)" />
            <select className="input" value={filter} onChange={e => setFilter(e.target.value)} style={{ width: 'auto' }}>
              <option value="all">All Tasks</option>
              <option value="mine">My Tasks</option>
              <option value="today">Today</option>
              <option value="personal">Personal Tasks</option>
              <option value="unassigned">Unassigned</option>
              <option value="overdue">Overdue</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={14} /> Add Task
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card">
          <CheckSquare size={40} />
          <p>No tasks match this filter</p>
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)} style={{ marginTop: 12 }}>
            <Plus size={14} /> Create your first task
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(task => {
            const isOverdue = task.deadline && isAfter(new Date(), new Date(task.deadline)) && task.status !== 'done'
            const isMyTask = task.assigned_to === user?.id || task.created_by === user?.id
            const canChangeStatus = user?.role !== 'employee' || isMyTask
            const isPersonal = !task.project_id
            const canDelete = isEmployee && isPersonal && task.created_by === user?.id

            return (
              <div key={task.id} className="card" style={{ padding: '14px 18px', borderLeft: isOverdue ? '3px solid var(--red)' : isPersonal ? '3px solid var(--accent)' : '3px solid transparent' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className={`badge ${priorityColors[task.priority]}`}>{task.priority}</span>
                      <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{task.title}</span>
                      {isOverdue && <span className="badge badge-red">Overdue</span>}
                      {isPersonal && <span className="badge badge-blue" style={{ fontSize: '0.65rem' }}>Personal</span>}
                    </div>
                    {task.description && <p style={{ color: 'var(--text2)', fontSize: '0.8rem', marginBottom: 6 }}>{task.description}</p>}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.77rem', color: 'var(--text3)' }}>
                      {task.assignee && <span>👤 {task.assignee.name}</span>}
                      {!task.assigned_to && <span style={{ color: 'var(--yellow)' }}>⚡ Unassigned</span>}
                      {task.deadline && <span style={{ color: isOverdue ? 'var(--red)' : 'inherit' }}>📅 Due: {format(new Date(task.deadline), 'MMM d, yyyy')}</span>}
                      {task.created_at && <span><Calendar size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />Created: {format(new Date(task.created_at), 'MMM d')}</span>}
                      {task.project_id && <span>📁 Project #{task.project_id}</span>}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                    {canDelete && (
                      <button className="btn btn-danger btn-sm" style={{ padding: '6px 8px' }} onClick={() => deleteTask(task.id)} title="Delete personal task">
                        <Trash2 size={14} />
                      </button>
                    )}
                    {!task.assigned_to && user?.role === 'employee' && (
                      <button className="btn btn-secondary btn-sm" onClick={() => selfAssign(task.id)}>Self-assign</button>
                    )}
                    {canChangeStatus && (
                      <select value={task.status} onChange={e => updateStatus(task.id, e.target.value)}
                        style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontFamily: 'var(--font)', fontSize: '0.82rem', padding: '6px 10px', cursor: 'pointer' }}>
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">In Review</option>
                        <option value="done">Done</option>
                      </select>
                    )}
                    {!canChangeStatus && <span className={`badge ${statusColors[task.status]}`}>{statusLabels[task.status]}</span>}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showModal && <CreateTaskModal onClose={() => setShowModal(false)} onSaved={() => { setShowModal(false); load() }} isEmployee={isEmployee} />}
    </div>
  )
}
