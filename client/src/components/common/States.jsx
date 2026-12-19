import { CircleAlert, Inbox, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react'
import { errorMessage, errorStatus } from '../../api/client'
import Button from './Button'

export function LoadingSkeleton({ label = 'Loading', count = 4 }) {
  return (
    <div className="skeletons" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, index) => <div className="skeleton" key={index} />)}
    </div>
  )
}

export function EmptyState({ title, description, icon: Icon = Inbox, children }) {
  return (
    <div className="state">
      <span className="state-icon"><Icon size={24} aria-hidden="true" /></span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {children}
    </div>
  )
}

export function ErrorState({ error, retry }) {
  const status = errorStatus(error)
  const unavailable = !status || status === 503
  const forbidden = status === 403
  return (
    <div role="alert">
      <EmptyState
        icon={unavailable ? WifiOff : forbidden ? ShieldAlert : CircleAlert}
        title={unavailable ? 'API unavailable' : forbidden ? 'Access denied' : 'Unable to load data'}
        description={errorMessage(error)}
      >
        {retry && <Button kind="secondary" onClick={retry}><RefreshCw size={15} /> Try again</Button>}
        {forbidden && <Button kind="quiet" to="/unauthorized">Access details</Button>}
      </EmptyState>
    </div>
  )
}
