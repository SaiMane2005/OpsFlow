import { Menu } from 'lucide-react'
import UserIdentity from './UserIdentity'

export default function Header({ title, user, openNavigation }) {
  return (
    <header className="workspace-header">
      <div className="header-title">
        <button className="icon-button menu-trigger" onClick={openNavigation} aria-label="Open navigation" aria-haspopup="dialog"><Menu size={22} /></button>
        <span>{title}</span>
      </div>
      <UserIdentity user={user} />
    </header>
  )
}
