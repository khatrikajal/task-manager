import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus, Eye, EyeOff, ShieldCheck, Zap, MailCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../api/axios'

const initialVerifyState = {
  pending: false,
  signupToken: '',
  expiresInMinutes: 0,
}

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [otpCode, setOtpCode] = useState('')
  const [verifyState, setVerifyState] = useState(initialVerifyState)
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const submitSignup = async () => {
    const res = await api.post('/auth/signup', form)
    setVerifyState({
      pending: true,
      signupToken: res.data.signup_token,
      expiresInMinutes: res.data.otp_expires_in_minutes || 10,
    })
    toast.success('Verification OTP sent to your email')
  }

  const verifySignup = async () => {
    if (otpCode.length !== 6) {
      toast.error('Please enter the 6-digit OTP')
      return
    }

    await api.post('/auth/signup/verify', {
      signup_token: verifyState.signupToken,
      otp_code: otpCode,
    })

    toast.success('Email verified. Manager account created.')
    navigate('/login')
  }

  const handle = async e => {
    e.preventDefault()
    if (!verifyState.pending && form.password.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }

    setLoading(true)
    try {
      if (verifyState.pending) {
        await verifySignup()
      } else {
        await submitSignup()
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Signup failed')
    } finally {
      setLoading(false)
    }
  }

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div style={styles.bg}>
      <div style={styles.glow} />
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}><Zap size={22} color="white" /></div>
          <span style={styles.logoText}>TaskFlow <span style={{ color: 'var(--accent)' }}>AI</span></span>
        </div>

        <h1 style={styles.title}>{verifyState.pending ? 'Verify your email' : 'Create workspace manager'}</h1>
        <p style={styles.sub}>
          {verifyState.pending
            ? `Enter OTP sent to ${form.email}. It expires in ${verifyState.expiresInMinutes} minutes.`
            : 'This setup works only once. Future accounts must be created by manager/team lead.'}
        </p>

        <form onSubmit={handle} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {!verifyState.pending && (
            <>
              <div>
                <label className="label">Full Name</label>
                <input className="input" type="text" placeholder="Your full name"
                  value={form.name} onChange={e => set('name', e.target.value)} required />
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input" type="email" placeholder="you@company.com"
                  value={form.email} onChange={e => set('email', e.target.value)} required />
              </div>
              <div>
                <label className="label">Password</label>
                <div style={{ position: 'relative' }}>
                  <input className="input" type={show ? 'text' : 'password'} placeholder="Min 6 characters"
                    style={{ paddingRight: 44 }}
                    value={form.password} onChange={e => set('password', e.target.value)} required />
                  <button type="button" onClick={() => setShow(!show)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)' }}>
                    {show ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div style={styles.roleInfo}>
                <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={14} />
                  <strong>Manager (Superadmin) capabilities:</strong> create team leads, assign permissions, and promote additional managers.
                </p>
              </div>
            </>
          )}

          {verifyState.pending && (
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
              <div style={styles.roleInfo}>
                <p style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MailCheck size={14} />
                  Your account will be stored in database only after OTP verification.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setVerifyState(initialVerifyState)
                  setOtpCode('')
                }}
              >
                Back to details
              </button>
            </>
          )}

          <button className="btn btn-primary w-full" type="submit" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? <div className="spinner" /> : (
              <>
                <UserPlus size={16} />
                {verifyState.pending ? 'Verify & Create Account' : 'Send Verification OTP'}
              </>
            )}
          </button>
        </form>

        <div className="divider" />
        <p style={{ textAlign: 'center', color: 'var(--text2)', fontSize: '0.9rem' }}>
          Already onboarded?{' '}
          <Link to="/login" style={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  bg: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', padding: 20, position: 'relative', overflow: 'hidden' },
  glow: { position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(108,99,255,0.08) 0%, transparent 70%)', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' },
  card: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 16, padding: '40px 36px', width: '100%', maxWidth: 460, position: 'relative', zIndex: 1 },
  logo: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 28 },
  logoIcon: { width: 36, height: 36, borderRadius: 10, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' },
  title: { fontSize: '1.6rem', fontWeight: 800, marginBottom: 6 },
  sub: { color: 'var(--text2)', fontSize: '0.9rem', marginBottom: 28 },
  link: { color: 'var(--accent)', textDecoration: 'none', fontWeight: 600, fontSize: '0.88rem' },
  roleInfo: { background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: '0.82rem', color: 'var(--text2)', lineHeight: 1.5 },
}
