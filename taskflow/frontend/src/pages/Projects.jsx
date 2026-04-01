import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, FolderKanban, Calendar, Users, Trash2, Edit, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const priorityBadge = { low: 'badge-green', medium: 'badge-yellow', high: 'badge-red' }
const statusBadge = { active: 'badge-blue', completed: 'badge-green', on_hold: 'badge-orange' }

function ProjectModal({ project, onClose, onSaved }) {
  const [form, setForm] = useState({ name: project?.name || '', description: project?.description || '', deadline: project?.deadline ? project.deadline.slice(0, 10) : '', priority: project?.priority || 'medium', status: project?.status || 'active' })
  const [loading, setLoading] = useState(false)

  const handle = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = { ...form, deadline: form.deadline ? new Date(form.deadline).toISOString() : null }
      if (project) await api.put(`/projects/${project.id}`, payload)
      else await api.post('/projects/', payload)
      toast.success(project ? 'Project updated!' : 'Project created!')
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2 className="modal-title">{project ? 'Edit Project' : 'Create New Project'}</h2>
        <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><label className="label">Project Name *</label><input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Customer Portal" /></div>
          <div><label className="label">Description</label><textarea className="input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What is this project about?" rows={3} style={{ resize: 'vertical' }} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div><label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </select>
            </div>
            <div><label className="label">Deadline</label><input className="input" type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))} /></div>
          </div>
          {project && <div><label className="label">Status</label>
            <select className="input" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              <option value="active">Active</option><option value="completed">Completed</option><option value="on_hold">On Hold</option>
            </select>
          </div>}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? <div className="spinner" /> : project ? 'Update' : 'Create Project'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Projects() {
  const { isManager } = useAuth()
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editProject, setEditProject] = useState(null)

  const load = () => api.get('/projects/').then(r => setProjects(r.data)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const del = async id => {
    if (!confirm('Delete this project and all its tasks?')) return
    await api.delete(`/projects/${id}`)
    toast.success('Project deleted')
    load()
  }

  if (loading) return <div className="page-loader"><div className="spinner" style={{ width: 32, height: 32 }} /></div>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Projects</h1>
          <p style={{ color: 'var(--text2)', fontSize: '0.88rem', marginTop: 2 }}>{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {isManager && <button className="btn btn-primary" onClick={() => { setEditProject(null); setModal(true) }}><Plus size={16} /> New Project</button>}
      </div>

      {projects.length === 0 ? (
        <div className="empty-state card"><FolderKanban size={40} /><p style={{ marginBottom: 12 }}>No projects yet</p>{isManager && <button className="btn btn-primary btn-sm" onClick={() => setModal(true)}><Plus size={14} /> Create your first project</button>}</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {projects.map(p => {
            const pct = p.task_count > 0 ? Math.round(p.completed_task_count / p.task_count * 100) : 0
            return (
              <div key={p.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, overflow: 'hidden', marginRight: 8 }}>
                    <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 4 }}>{p.name}</h3>
                    {p.description && <p style={{ color: 'var(--text2)', fontSize: '0.8rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.description}</p>}
                  </div>
                  <span className={`badge ${priorityBadge[p.priority]}`}>{p.priority}</span>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`badge ${statusBadge[p.status]}`}>{p.status.replace('_', ' ')}</span>
                </div>

                {/* Progress */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text2)', marginBottom: 6 }}>
                    <span>{p.completed_task_count}/{p.task_count} tasks</span><span style={{ fontWeight: 700, color: 'var(--accent)' }}>{pct}%</span>
                  </div>
                  <div style={{ height: 5, background: 'var(--border)', borderRadius: 4 }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)', borderRadius: 4, transition: 'width 0.3s' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text3)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={12} /> {p.members?.length || 0} members</span>
                  {p.deadline && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} /> {format(new Date(p.deadline), 'MMM d, yyyy')}</span>}
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <Link to={`/projects/${p.id}`} className="btn btn-secondary btn-sm" style={{ flex: 1, textDecoration: 'none', justifyContent: 'center' }}>
                    View <ArrowRight size={12} />
                  </Link>
                  {isManager && <>
                    <button className="btn btn-secondary btn-sm" onClick={() => { setEditProject(p); setModal(true) }}><Edit size={14} /></button>
                    <button className="btn btn-danger btn-sm" onClick={() => del(p.id)}><Trash2 size={14} /></button>
                  </>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modal && <ProjectModal project={editProject} onClose={() => setModal(false)} onSaved={() => { setModal(false); load() }} />}
    </div>
  )
}
