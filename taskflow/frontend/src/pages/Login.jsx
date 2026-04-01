import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogIn, Eye, EyeOff, ShieldCheck, Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const initialOtpState = {
  required: false,
  otpToken: '',
  expiresInMinutes: 0,
}

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [otpCode, setOtpCode] = useState('')
  const [otpState, setOtpState] = useState(initialOtpState)
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const submitCredentials = async () => {
    const res = await api.post('/auth/login', form)
    if (res.data.requires_otp) {
      setOtpState({
        required: true,
        otpToken: res.data.otp_token,
        expiresInMinutes: res.data.otp_expires_in_minutes || 10,
      })
      toast.success('OTP sent to your registered email')
      return
    }

    login(res.data.access_token, res.data.user)
    toast.success(`Welcome back, ${res.data.user.name}!`)
    navigate('/dashboard')
  }

  const submitOtp = async () => {
    if (otpCode.length !== 6) {
      toast.error('Please enter the 6-digit OTP')
      return
    }

    const res = await api.post('/auth/verify-login-otp', {
      otp_token: otpState.otpToken,
      otp_code: otpCode,
    })

    login(res.data.access_token, res.data.user)
    toast.success(`Welcome back, ${res.data.user.name}!`)
    navigate('/dashboard')
  }

  const handle = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      if (otpState.required) {
        await submitOtp()
      } else {
        await submitCredentials()
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.bg}>
      <div style={styles.glow} />
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}><Zap size={22} color="white" /></div>
          <span style={styles.logoText}>TaskFlow <span style={{ color: 'var(--accent)' }}>AI</span></span>
        </div>

        <h1 style={styles.title}>{otpState.required ? 'Verify manager login' : 'Welcome back'}</h1>
        <p style={styles.sub}>
          {otpState.required
            ? `Enter the OTP sent to ${form.email}. It expires in ${otpState.expiresInMinutes} minutes.`
            : 'Sign in to your workspace'}
        </p>

        <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {!otpState.required && (
            <>
              <div>
                <label className="label">Email</label>
                <input className="input" type="email" placeholder="you@company.com"
                  value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div>
                <label className="label">Password</label>
                <div style={{ position: 'relative' }}>
                  <input className="input" type={show ? 'text' : 'password'} placeholder="********"
                    style={{ paddingRight: 44 }}
                    value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
                  <button type="button" onClick={() => setShow(!show)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)' }}>
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div style={{ textAlign: 'right', marginTop: -8 }}>
                <Link to="/forgot-password" style={styles.link}>Forgot password?</Link>
              </div>
            </>
          )}

          {otpState.required && (
            <>
              <div>
                <label className="label">One-Time Password</label>
                <input
                  className="input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>
              <div style={styles.otpHint}>
                <ShieldCheck size={14} />
                Manager accounts require email OTP on every login.
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setOtpState(initialOtpState)
                  setOtpCode('')
                }}
              >
                Back to password login
              </button>
            </>
          )}

          <button className="btn btn-primary w-full" type="submit" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? <div className="spinner" /> : <><LogIn size={16} /> {otpState.required ? 'Verify OTP' : 'Sign In'}</>}
          </button>
        </form>

        <div className="divider" />
        <p style={{ textAlign: 'center', color: 'var(--text2)', fontSize: '0.9rem' }}>
          Need first manager account? <Link to="/signup" style={styles.link}>Set up workspace</Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  bg: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: 20, position: 'relative', overflow: 'hidden' },
  glow: { position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(108,99,255,0.08) 0%, transparent 70%)', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' },
  card: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 16, padding: '40px 36px', width: '100%', maxWidth: 420, position: 'relative', zIndex: 1 },
  logo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 },
  logoIcon: { width: 36, height: 36, borderRadius: 10, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' },
  title: { fontSize: '1.6rem', fontWeight: 800, marginBottom: 6 },
  sub: { color: 'var(--text2)', fontSize: '0.9rem', marginBottom: 28 },
  link: { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600, fontSize: '0.88rem' },
  otpHint: { display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text2)', fontSize: '0.82rem', marginTop: -4 },
}
