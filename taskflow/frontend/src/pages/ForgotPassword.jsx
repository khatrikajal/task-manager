import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const handle = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setSent(true)
      toast.success('Reset link sent if email exists!')
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.bg}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}><Zap size={22} color="white" /></div>
          <span style={styles.logoText}>TaskFlow <span style={{ color: 'var(--accent)' }}>AI</span></span>
        </div>
        {sent ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📧</div>
            <h2 style={{ fontWeight: 800, marginBottom: 8 }}>Check your inbox</h2>
            <p style={{ color: 'var(--text2)', fontSize: '0.9rem', marginBottom: 24 }}>
              If <strong>{email}</strong> exists, we've sent a reset link. Check your spam folder too.
            </p>
            <Link to="/login" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
              <ArrowLeft size={16} /> Back to Login
            </Link>
          </div>
        ) : (
          <>
            <h1 style={styles.title}>Forgot password?</h1>
            <p style={styles.sub}>Enter your email to receive a reset link</p>
            <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label className="label">Email Address</label>
                <input className="input" type="email" placeholder="you@company.com"
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <button className="btn btn-primary w-full" type="submit" disabled={loading}>
                {loading ? <div className="spinner" /> : <><Mail size={16} /> Send Reset Link</>}
              </button>
            </form>
            <div className="divider" />
            <Link to="/login" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text2)', textDecoration: 'none', fontSize: '0.88rem', justifyContent: 'center' }}>
              <ArrowLeft size={14} /> Back to Login
            </Link>
          </>
        )}
      </div>
    </div>
  )
}

export default ForgotPassword

const styles = {
  bg: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: 20 },
  card: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 16, padding: '40px 36px', width: '100%', maxWidth: 420 },
  logo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 },
  logoIcon: { width: 36, height: 36, borderRadius: 10, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' },
  title: { fontSize: '1.6rem', fontWeight: 800, marginBottom: 6 },
  sub: { color: 'var(--text2)', fontSize: '0.9rem', marginBottom: 28 },
}
