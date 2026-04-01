import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, FolderKanban, CheckSquare, BarChart2, Bot, Users, LogOut, Zap, Menu, X, ChevronRight, UserCircle, Calendar } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const navItems = [
  { to: '/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/projects',    icon: FolderKanban,    label: 'Projects' },
  { to: '/tasks',       icon: CheckSquare,     label: 'Tasks' },
  { to: '/calendar',    icon: Calendar,        label: 'Calendar' },
  { to: '/performance', icon: BarChart2,        label: 'Performance' },
  { to: '/team',        icon: Users,           label: 'Team', roles: ['manager', 'team_lead'] },
  { to: '/ai',          icon: Bot,             label: 'AI Assistant' },
]

const roleColors = { manager: '#6c63ff', team_lead: '#3b82f6', employee: '#22c55e' }
const roleLabels  = { manager: 'Manager (Superadmin)', team_lead: 'Team Lead', employee: 'Employee' }

export default function Layout() {
  const { user, logout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const handleLogout = () => { logout(); toast.success('Logged out!'); navigate('/login') }
  const visible = navItems.filter(n => !n.roles || n.roles.includes(user?.role))

  const Sidebar = ({ mobile = false }) => {
    const wide = !collapsed || mobile
    return (
      <aside style={{ ...S.sidebar, width: wide ? 240 : 68 }}>
        <div style={S.logoRow}>
          <div style={{ display:'flex', alignItems:'center', gap:10, overflow:'hidden' }}>
            <div style={S.logoIcon}><Zap size={18} color="white" /></div>
            {wide && <span style={S.logoText}>TaskFlow <span style={{ color:'var(--accent)' }}>AI</span></span>}
          </div>
          {!mobile
            ? <button onClick={() => setCollapsed(!collapsed)} style={S.iconBtn}><ChevronRight size={14} style={{ transform: collapsed ? 'rotate(0)':'rotate(180deg)', transition:'0.2s' }} /></button>
            : <button onClick={() => setMobileOpen(false)} style={S.iconBtn}><X size={16} /></button>
          }
        </div>
        {wide
          ? <div style={S.userCard}>
              <div style={S.avatar}>{user?.name?.charAt(0).toUpperCase()}</div>
              <div style={{ overflow:'hidden' }}>
                <div style={{ fontWeight:600, fontSize:'0.88rem', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.name}</div>
                <span style={{ ...S.rolePill, background:`${roleColors[user?.role]}22`, color:roleColors[user?.role] }}>{roleLabels[user?.role]}</span>
              </div>
            </div>
          : <div style={{ display:'flex', justifyContent:'center', padding:'12px 0' }}>
              <div style={{ ...S.avatar, width:32, height:32, fontSize:'0.8rem' }}>{user?.name?.charAt(0).toUpperCase()}</div>
            </div>
        }
        <div className="divider" style={{ margin:'6px 0' }} />
        <nav style={{ flex:1, display:'flex', flexDirection:'column', gap:2 }}>
          {visible.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} onClick={() => mobile && setMobileOpen(false)}
              style={({ isActive }) => ({ ...S.navItem, background: isActive?'var(--accent-glow)':'transparent', color: isActive?'var(--accent)':'var(--text2)', borderLeft: isActive?'2px solid var(--accent)':'2px solid transparent', justifyContent: wide?'flex-start':'center', padding: wide?'10px 14px':'10px 0' })}>
              <Icon size={18} style={{ flexShrink:0 }} />
              {wide && <span style={{ fontSize:'0.9rem', fontWeight:500 }}>{label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="divider" style={{ margin:'6px 0' }} />
        <NavLink to="/profile" onClick={() => mobile && setMobileOpen(false)}
          style={({ isActive }) => ({ ...S.navItem, background: isActive?'var(--accent-glow)':'transparent', color: isActive?'var(--accent)':'var(--text2)', borderLeft: isActive?'2px solid var(--accent)':'2px solid transparent', justifyContent: wide?'flex-start':'center', padding: wide?'10px 14px':'10px 0', marginBottom:2 })}>
          <UserCircle size={18} style={{ flexShrink:0 }} />
          {wide && <span style={{ fontSize:'0.9rem', fontWeight:500 }}>Profile</span>}
        </NavLink>
        <button onClick={handleLogout} style={{ ...S.navItem, width:'100%', background:'none', border:'none', cursor:'pointer', color:'var(--text3)', justifyContent: wide?'flex-start':'center', padding: wide?'10px 14px':'10px 0' }}>
          <LogOut size={18} style={{ flexShrink:0 }} />
          {wide && <span style={{ fontSize:'0.9rem' }}>Logout</span>}
        </button>
      </aside>
    )
  }

  return (
    <div style={S.shell}>
      <div className="tf-desktop"><Sidebar /></div>
      {mobileOpen && (
        <div style={{ position:'fixed', inset:0, zIndex:200, display:'flex' }}>
          <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.65)' }} onClick={() => setMobileOpen(false)} />
          <div style={{ position:'relative', zIndex:1 }}><Sidebar mobile /></div>
        </div>
      )}
      <div style={S.main}>
        <div className="tf-topbar">
          <button onClick={() => setMobileOpen(true)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text)', display:'flex' }}><Menu size={22} /></button>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={S.logoIcon}><Zap size={16} color="white" /></div>
            <span style={{ fontWeight:800, fontSize:'1rem' }}>TaskFlow <span style={{ color:'var(--accent)' }}>AI</span></span>
          </div>
          <div style={{ width:22 }} />
        </div>
        <div style={S.content}><Outlet /></div>
      </div>
      <style>{`.tf-desktop{display:flex}.tf-topbar{display:none;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--border);background:var(--bg2)}@media(max-width:768px){.tf-desktop{display:none!important}.tf-topbar{display:flex!important}}`}</style>
    </div>
  )
}

const S = {
  shell:    { display:'flex', minHeight:'100vh', background:'var(--bg)' },
  sidebar:  { background:'var(--bg2)', borderRight:'1px solid var(--border)', height:'100vh', position:'sticky', top:0, display:'flex', flexDirection:'column', padding:'16px 0', transition:'width 0.2s ease', overflow:'hidden', flexShrink:0 },
  logoRow:  { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 14px 12px', minHeight:44 },
  logoIcon: { width:32, height:32, borderRadius:8, background:'var(--accent)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  logoText: { fontSize:'1.05rem', fontWeight:800 },
  iconBtn:  { background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:6, cursor:'pointer', color:'var(--text2)', padding:'3px 6px', display:'flex', alignItems:'center' },
  userCard: { display:'flex', alignItems:'center', gap:10, padding:'8px 14px' },
  avatar:   { width:36, height:36, borderRadius:10, background:'var(--accent)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:'0.9rem', color:'white', flexShrink:0 },
  rolePill: { fontSize:'0.7rem', fontWeight:600, padding:'2px 8px', borderRadius:20, display:'inline-block', marginTop:2 },
  navItem:  { display:'flex', alignItems:'center', gap:10, borderRadius:8, textDecoration:'none', transition:'all 0.15s', marginInline:8 },
  main:     { flex:1, display:'flex', flexDirection:'column', overflow:'hidden', minWidth:0 },
  content:  { flex:1, overflow:'auto', padding:'28px 32px' },
}
