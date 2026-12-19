import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { errorMessage } from '../api/client'
import Header from '../components/layout/Header'
import Sidebar from '../components/layout/Sidebar'
import { useAuth, useToast } from '../context/contexts'

const titles = {
  '/dashboard': 'Dashboard',
  '/incidents': 'All Incidents',
  '/incidents/mine': 'My Incidents',
  '/incidents/new': 'Create Incident',
  '/users': 'User Management',
}

export default function Workspace() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const notify = useToast()
  const drawer = useRef(null)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 900px)')
    const closeOnDesktop = () => { if (desktop.matches) drawer.current?.close() }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  async function signOut() {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await logout()
    } catch (error) {
      notify(errorMessage(error), 'error')
      setLoggingOut(false)
    }
  }

  const menuProps = { user, logout: signOut, loggingOut }
  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="desktop-sidebar"><Sidebar {...menuProps} /></div>
      <dialog ref={drawer} className="drawer" aria-label="Workspace navigation">
        <Sidebar {...menuProps} mobile onClose={() => drawer.current.close()} />
      </dialog>
      <div className="workspace-body">
        <Header title={titles[pathname] || 'Incident Details'} user={user} openNavigation={() => drawer.current.showModal()} />
        <main className="workspace-content" id="main-content" tabIndex={-1}><Outlet /></main>
      </div>
    </div>
  )
}
