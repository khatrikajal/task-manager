import { Link } from 'react-router-dom'
import { Home, AlertTriangle } from 'lucide-react'

export default function NotFound() {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', flexDirection: 'column', gap: 20, textAlign: 'center', padding: 24
    }}>
      <div style={{ width: 72, height: 72, borderRadius: 20, background: 'rgba(239,68,68,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(239,68,68,0.2)' }}>
        <AlertTriangle size={36} color="var(--red)" />
      </div>
      <div>
        <h1 style={{ fontSize: '4rem', fontWeight: 900, color: 'var(--accent)', lineHeight: 1 }}>404</h1>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, margin: '8px 0 6px' }}>Page Not Found</h2>
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>The page you're looking for doesn't exist or has been moved.</p>
      </div>
      <Link to="/dashboard" className="btn btn-primary" style={{ textDecoration: 'none', marginTop: 8 }}>
        <Home size={16} /> Back to Dashboard
      </Link>
    </div>
  )
}
