import { LayoutDashboard, List, LogOut, Plus, UserRound, Users, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import Brand from './Brand'
import UserIdentity from './UserIdentity'
import Button from '../common/Button'

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/incidents', label: 'All Incidents', icon: List },
  { to: '/incidents/mine', label: 'My Incidents', icon: UserRound },
  { to: '/incidents/new', label: 'Create Incident', icon: Plus },
  { to: '/users', label: 'User Management', icon: Users, role: 'ADMIN' },
]

export default function Sidebar({ user, onClose, logout, loggingOut, mobile = false }) {
  return (
    <aside className="sidebar" aria-label="Workspace">
      <div className="sidebar-brand">
        <Link to="/dashboard" onClick={onClose}><Brand /></Link>
        {mobile && <button className="icon-button" onClick={onClose} aria-label="Close navigation"><X size={22} /></button>}
      </div>
      <nav className="side-nav" aria-label="Workspace navigation">
        {nav.filter((item) => !item.role || item.role === user.role).map(({ to, label, icon: Icon }) => (
          <NavLink end to={to} key={to} onClick={onClose}><Icon size={18} aria-hidden="true" />{label}</NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <UserIdentity user={user} />
        <Button kind="sidebar" busy={loggingOut} onClick={logout}><LogOut size={17} />{loggingOut ? 'Signing out…' : 'Sign out'}</Button>
      </div>
    </aside>
  )
}
