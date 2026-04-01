import { useState } from 'react'
import { Lock, Save, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

const roleColors = { manager: '#6c63ff', team_lead: '#3b82f6', employee: '#22c55e' }
const roleLabels = { manager: 'Manager (Superadmin)', team_lead: 'Team Lead', employee: 'Employee' }

export default function Profile() {
  const { user } = useAuth()
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm: '' })
  const [showPw, setShowPw] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)

  const changePassword = async e => {
    e.preventDefault()
    if (pwForm.new_password !== pwForm.confirm) return toast.error("New passwords don't match")
    if (pwForm.new_password.length < 6) return toast.error('Password must be at least 6 characters')

    setPwLoading(true)
    try {
      await api.post('/auth/change-password', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      })
      toast.success('Password changed successfully')
      setPwForm({ current_password: '', new_password: '', confirm: '' })
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Current password is incorrect')
    } finally {
      setPwLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 560 }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>My Profile</h1>
        <p style={{ color: 'var(--text2)', fontSize: '0.88rem', marginTop: 2 }}>View your account details</p>
      </div>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 24 }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: `${roleColors[user?.role]}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', fontWeight: 800, color: roleColors[user?.role], border: `2px solid ${roleColors[user?.role]}44` }}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 style={{ fontWeight: 800, fontSize: '1.1rem' }}>{user?.name}</h2>
            <p style={{ color: 'var(--text2)', fontSize: '0.85rem', marginTop: 2 }}>{user?.email}</p>
            <span style={{ display: 'inline-block', marginTop: 6, fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: `${roleColors[user?.role]}22`, color: roleColors[user?.role] }}>
              {roleLabels[user?.role]}
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {[
            { label: 'Full Name', value: user?.name },
            { label: 'Email', value: user?.email },
            { label: 'Role', value: roleLabels[user?.role] },
            { label: 'Status', value: user?.is_active ? 'Active' : 'Inactive' },
          ].map(({ label, value }) => (
            <div key={label}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text3)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>{label}</div>
              <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
          <Lock size={16} color="var(--accent)" />
          <h3 style={{ fontWeight: 700 }}>Change Password</h3>
        </div>
        <form onSubmit={changePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="label">Current Password</label>
            <div style={{ position: 'relative' }}>
              <input className="input" type={showPw ? 'text' : 'password'} style={{ paddingRight: 44 }}
                value={pwForm.current_password} onChange={e => setPwForm(f => ({ ...f, current_password: e.target.value }))} required placeholder="Your current password" />
              <button type="button" onClick={() => setShowPw(!showPw)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)' }}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div>
            <label className="label">New Password</label>
            <input className="input" type="password" value={pwForm.new_password}
              onChange={e => setPwForm(f => ({ ...f, new_password: e.target.value }))} required placeholder="Min 6 characters" />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input className="input" type="password" value={pwForm.confirm}
              onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} required placeholder="Repeat new password" />
            {pwForm.confirm && pwForm.new_password !== pwForm.confirm &&
              <p style={{ color: 'var(--red)', fontSize: '0.78rem', marginTop: 4 }}>Passwords don't match</p>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={pwLoading}>
              {pwLoading ? <div className="spinner" /> : <><Save size={15} /> Update Password</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
