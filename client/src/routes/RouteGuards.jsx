import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ErrorState, LoadingSkeleton } from '../components/common/States'
import { useAuth } from '../context/contexts'

function SessionState({ error, retry }) {
  return <main className="center-screen panel">{error ? <ErrorState error={error} retry={retry} /> : <LoadingSkeleton label="Checking session" count={3} />}</main>
}

export function ProtectedRoute({ role }) {
  const auth = useAuth()
  const location = useLocation()
  if (auth.loading || auth.error) return <SessionState error={auth.error} retry={auth.retry} />
  if (!auth.user) return <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />
  if (role && auth.user.role !== role) return <Navigate replace to="/unauthorized" />
  return <Outlet />
}

export function GuestRoute() {
  const auth = useAuth()
  const location = useLocation()
  if (auth.loading || auth.error) return <SessionState error={auth.error} retry={auth.retry} />
  if (auth.user) {
    const from = location.state?.from
    const destination = typeof from === 'string' && /^\/(dashboard|incidents|users)(\/|\?|$)/.test(from) ? from : '/dashboard'
    return <Navigate replace to={destination} />
  }
  return <Outlet />
}
