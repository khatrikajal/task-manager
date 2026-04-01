import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths, parseISO } from 'date-fns'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const priorityColors = { low: '#22c55e', medium: '#eab308', high: '#ef4444' }
const statusColors = { todo: '#6b7280', in_progress: '#3b82f6', review: '#eab308', done: '#22c55e' }

function CreateTaskModal({ date, onClose, onSaved, isEmployee }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    deadline: date ? format(date, 'yyyy-MM-dd') : ''
  })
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
        <h2 className="modal-title">Create Task {date && `for ${format(date, 'MMM d, yyyy')}`}</h2>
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

function DayDetailModal({ date, tasks, onClose }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 500 }}>
        <h2 className="modal-title">{format(date, 'EEEE, MMMM d, yyyy')}</h2>
        {tasks.length === 0 ? (
          <p style={{ color: 'var(--text3)', textAlign: 'center', padding: 20 }}>No tasks for this day</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 400, overflow: 'auto' }}>
            {tasks.map(task => (
              <div key={task.id} style={{ padding: '10px 14px', background: 'var(--bg3)', borderRadius: 8, borderLeft: `3px solid ${priorityColors[task.priority]}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{task.title}</span>
                  <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 12, background: `${statusColors[task.status]}22`, color: statusColors[task.status] }}>
                    {task.status.replace('_', ' ')}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: '0.75rem', color: 'var(--text3)', marginTop: 4 }}>
                  {task.assignee_name && <span>👤 {task.assignee_name}</span>}
                  {task.project_id && <span>📁 Project #{task.project_id}</span>}
                  {!task.project_id && <span style={{ color: 'var(--accent)' }}>Personal</span>}
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

export default function Calendar() {
  const { user } = useAuth()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [calendarData, setCalendarData] = useState({})
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedDate, setSelectedDate] = useState(null)
  const [showDayDetail, setShowDayDetail] = useState(false)

  const loadCalendar = async () => {
    setLoading(true)
    try {
      const month = currentDate.getMonth() + 1
      const year = currentDate.getFullYear()
      const res = await api.get(`/tasks/calendar?month=${month}&year=${year}`)
      setCalendarData(res.data.tasks || {})
    } catch (err) {
      toast.error('Failed to load calendar')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadCalendar() }, [currentDate])

  const goToPrevMonth = () => setCurrentDate(subMonths(currentDate, 1))
  const goToNextMonth = () => setCurrentDate(addMonths(currentDate, 1))
  const goToToday = () => setCurrentDate(new Date())

  const handleDayClick = (day) => {
    setSelectedDate(day)
    const dateKey = format(day, 'yyyy-MM-dd')
    const dayTasks = calendarData[dateKey] || []
    if (dayTasks.length > 0) {
      setShowDayDetail(true)
    } else {
      setShowCreateModal(true)
    }
  }

  // Generate calendar grid
  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 })
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 })

  const days = []
  let day = calendarStart
  while (day <= calendarEnd) {
    days.push(day)
    day = addDays(day, 1)
  }

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  if (loading) {
    return <div className="page-loader"><div className="spinner" style={{ width: 32, height: 32 }} /></div>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Calendar</h1>
          <p style={{ color: 'var(--text2)', fontSize: '0.88rem', marginTop: 2 }}>View and manage your tasks</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setSelectedDate(new Date()); setShowCreateModal(true) }}>
          <Plus size={14} /> Add Task
        </button>
      </div>

      {/* Calendar Card */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {/* Month Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <button className="btn btn-secondary btn-sm" onClick={goToPrevMonth}>
            <ChevronLeft size={16} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{format(currentDate, 'MMMM yyyy')}</h2>
            <button className="btn btn-secondary btn-sm" onClick={goToToday} style={{ fontSize: '0.75rem' }}>Today</button>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={goToNextMonth}>
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Week Day Headers */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', borderBottom: '1px solid var(--border)' }}>
          {weekDays.map(d => (
            <div key={d} style={{ padding: '10px', textAlign: 'center', fontWeight: 600, fontSize: '0.8rem', color: 'var(--text2)', background: 'var(--bg3)' }}>
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
          {days.map((day, idx) => {
            const dateKey = format(day, 'yyyy-MM-dd')
            const dayTasks = calendarData[dateKey] || []
            const isCurrentMonth = isSameMonth(day, currentDate)
            const isToday = isSameDay(day, new Date())

            return (
              <div
                key={idx}
                onClick={() => handleDayClick(day)}
                style={{
                  minHeight: 90,
                  padding: '8px',
                  borderRight: idx % 7 !== 6 ? '1px solid var(--border)' : 'none',
                  borderBottom: '1px solid var(--border)',
                  background: isToday ? 'var(--accent-glow)' : isCurrentMonth ? 'transparent' : 'var(--bg3)',
                  cursor: 'pointer',
                  transition: 'background 0.15s'
                }}
                onMouseEnter={e => { if (!isToday) e.currentTarget.style.background = 'var(--bg3)' }}
                onMouseLeave={e => { if (!isToday) e.currentTarget.style.background = isCurrentMonth ? 'transparent' : 'var(--bg3)' }}
              >
                <div style={{
                  fontWeight: isToday ? 700 : 500,
                  fontSize: '0.85rem',
                  color: isToday ? 'var(--accent)' : isCurrentMonth ? 'var(--text)' : 'var(--text3)',
                  marginBottom: 4
                }}>
                  {format(day, 'd')}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {dayTasks.slice(0, 3).map(task => (
                    <div
                      key={task.id}
                      style={{
                        fontSize: '0.7rem',
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: `${priorityColors[task.priority]}22`,
                        color: priorityColors[task.priority],
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                      title={task.title}
                    >
                      {task.title}
                    </div>
                  ))}
                  {dayTasks.length > 3 && (
                    <div style={{ fontSize: '0.65rem', color: 'var(--text3)', paddingLeft: 6 }}>
                      +{dayTasks.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="card" style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', fontSize: '0.8rem' }}>
          <span style={{ fontWeight: 600, color: 'var(--text2)' }}>Priority:</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: priorityColors.low }}></span> Low
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: priorityColors.medium }}></span> Medium
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: priorityColors.high }}></span> High
          </span>
        </div>
      </div>

      {/* Modals */}
      {showCreateModal && (
        <CreateTaskModal
          date={selectedDate}
          onClose={() => setShowCreateModal(false)}
          onSaved={() => { setShowCreateModal(false); loadCalendar() }}
          isEmployee={user?.role === 'employee'}
        />
      )}
      {showDayDetail && selectedDate && (
        <DayDetailModal
          date={selectedDate}
          tasks={calendarData[format(selectedDate, 'yyyy-MM-dd')] || []}
          onClose={() => setShowDayDetail(false)}
        />
      )}
    </div>
  )
}
