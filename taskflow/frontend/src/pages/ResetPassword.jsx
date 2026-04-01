import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { KeyRound, Eye, EyeOff, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const token = params.get('token')

  const handle = async e => {
    e.preventDefault()
    if (password !== confirm) return toast.error('Passwords do not match')
    if (password.length < 6) return toast.error('Password must be at least 6 characters')
    setLoading(true)
    try {
      await api.post('/auth/reset-password', { token, new_password: password })
      toast.success('Password reset successfully!')
      navigate('/login')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Reset failed — link may be expired')
    } finally {
      setLoading(false)
    }
  }

  if (!token) return (
    <div style={styles.bg}>
      <div style={styles.card}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>❌</div>
          <h2 style={{ marginBottom: 8 }}>Invalid Link</h2>
          <p style={{ color: 'var(--text2)', marginBottom: 20 }}>This reset link is invalid or expired.</p>
          <Link to="/forgot-password" className="btn btn-primary" style={{ textDecoration: 'none' }}>Request new link</Link>
        </div>
      </div>
    </div>
  )

  return (
    <div style={styles.bg}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}><Zap size={22} color="white" /></div>
          <span style={styles.logoText}>TaskFlow <span style={{ color: 'var(--accent)' }}>AI</span></span>
        </div>
        <h1 style={styles.title}>Set new password</h1>
        <p style={styles.sub}>Choose a strong password for your account</p>
        <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label className="label">New Password</label>
            <div style={{ position: 'relative' }}>
              <input className="input" type={show ? 'text' : 'password'} placeholder="Min 6 characters"
                style={{ paddingRight: 44 }} value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShow(!show)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)' }}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <div>
            <label className="label">Confirm Password</label>
            <input className="input" type="password" placeholder="Repeat password"
              value={confirm} onChange={e => setConfirm(e.target.value)} required />
            {confirm && password !== confirm && <p style={{ color: 'var(--red)', fontSize: '0.8rem', marginTop: 4 }}>Passwords don't match</p>}
          </div>
          <button className="btn btn-primary w-full" type="submit" disabled={loading}>
            {loading ? <div className="spinner" /> : <><KeyRound size={16} /> Reset Password</>}
          </button>
        </form>
      </div>
    </div>
  )
}

const styles = {
  bg: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: 20 },
  card: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 16, padding: '40px 36px', width: '100%', maxWidth: 420 },
  logo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 },
  logoIcon: { width: 36, height: 36, borderRadius: 10, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' },
  title: { fontSize: '1.6rem', fontWeight: 800, marginBottom: 6 },
  sub: { color: 'var(--text2)', fontSize: '0.9rem', marginBottom: 28 },
}
