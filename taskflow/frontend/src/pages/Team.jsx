import { useEffect, useState } from 'react'
import { Users, Mail, Shield, UserPlus, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const roleColors = { manager: '#6c63ff', team_lead: '#3b82f6', employee: '#22c55e' }
const roleLabels = { manager: 'Manager', team_lead: 'Team Lead', employee: 'Employee' }

export default function Team() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [savingRoleId, setSavingRoleId] = useState(null)
  const [roleDrafts, setRoleDrafts] = useState({})
  const [form, setForm] = useState({ name: '', email: '', role: user?.role === 'manager' ? 'team_lead' : 'employee' })

  const canCreateUsers = user?.role === 'manager' || user?.role === 'team_lead'
  const canManageRoles = user?.role === 'manager'

  const createRoleOptions = user?.role === 'manager'
    ? ['team_lead', 'employee', 'manager']
    : ['employee']

  const loadUsers = async () => {
    setLoading(true)
    try {
      const res = await api.get('/auth/users')
      setUsers(res.data)
      setRoleDrafts(Object.fromEntries(res.data.map(u => [u.id, u.role])))
    } catch (err) {
      setUsers([])
      toast.error(err.response?.data?.detail || 'Unable to load team members')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const createUser = async e => {
    e.preventDefault()
    setCreating(true)
    try {
      await api.post('/auth/users', form)
      toast.success('User created and credential email sent')
      setForm({ name: '', email: '', role: createRoleOptions[0] })
      await loadUsers()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create user')
    } finally {
      setCreating(false)
    }
  }

  const saveRole = async targetUser => {
    const selectedRole = roleDrafts[targetUser.id]
    if (!selectedRole || selectedRole === targetUser.role) return

    setSavingRoleId(targetUser.id)
    try {
      await api.patch(`/auth/users/${targetUser.id}/role`, { role: selectedRole })
      toast.success(`${targetUser.name} is now ${roleLabels[selectedRole]}`)
      await loadUsers()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update role')
    } finally {
      setSavingRoleId(null)
    }
  }

  if (loading) return <div className="page-loader"><div className="spinner" style={{ width: 32, height: 32 }} /></div>

  const byRole = {
    manager: users.filter(u => u.role === 'manager'),
    team_lead: users.filter(u => u.role === 'team_lead'),
    employee: users.filter(u => u.role === 'employee'),
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Team</h1>
        <p style={{ color: 'var(--text2)', fontSize: '0.88rem', marginTop: 2 }}>
          {users.length} members in your workspace
        </p>
      </div>

      {canCreateUsers && (
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <UserPlus size={16} color="var(--accent)" />
            <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>Create user and send credentials</h2>
          </div>
          <form onSubmit={createUser} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <input
              className="input"
              placeholder="Full name"
              value={form.name}
              onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
              required
            />
            <input
              className="input"
              type="email"
              placeholder="Email address"
              value={form.email}
              onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
              required
            />
            <select
              className="input"
              value={form.role}
              onChange={e => setForm(prev => ({ ...prev, role: e.target.value }))}
            >
              {createRoleOptions.map(role => (
                <option key={role} value={role}>{roleLabels[role]}</option>
              ))}
            </select>
            <button className="btn btn-primary" type="submit" disabled={creating}>
              {creating ? <div className="spinner" /> : <><Sparkles size={16} /> Create & Email</>}
            </button>
          </form>
          <p style={{ marginTop: 10, color: 'var(--text2)', fontSize: '0.8rem' }}>
            Team lead can create only employees. Manager can also create other managers (superadmin level).
          </p>
        </div>
      )}

      {Object.entries(byRole).map(([role, members]) => members.length > 0 && (
        <div key={role}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Shield size={14} color={roleColors[role]} />
            <h2 style={{ fontSize: '0.9rem', fontWeight: 700, color: roleColors[role], textTransform: 'uppercase', letterSpacing: 1 }}>
              {roleLabels[role]}s ({members.length})
            </h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
            {members.map(u => (
              <div key={u.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `${roleColors[u.role]}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem', color: roleColors[u.role], flexShrink: 0 }}>
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text3)', fontSize: '0.77rem', marginTop: 2 }}>
                      <Mail size={10} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</span>
                    </div>
                  </div>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: u.is_active ? 'var(--green)' : 'var(--text3)', flexShrink: 0 }} />
                </div>

                {canManageRoles && u.id !== user?.id && (
                  <div style={{ marginTop: 14, display: 'grid', gridTemplateColumns: '1fr auto', gap: 8 }}>
                    <select
                      className="input"
                      value={roleDrafts[u.id] || u.role}
                      onChange={e => setRoleDrafts(prev => ({ ...prev, [u.id]: e.target.value }))}
                    >
                      {Object.keys(roleLabels).map(roleOption => (
                        <option key={roleOption} value={roleOption}>{roleLabels[roleOption]}</option>
                      ))}
                    </select>
                    <button
                      className="btn btn-secondary"
                      disabled={savingRoleId === u.id || roleDrafts[u.id] === u.role}
                      onClick={() => saveRole(u)}
                    >
                      {savingRoleId === u.id ? <div className="spinner" /> : 'Save'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {users.length === 0 && (
        <div className="empty-state card"><Users size={40} /><p>No team members yet</p></div>
      )}
    </div>
  )
}
