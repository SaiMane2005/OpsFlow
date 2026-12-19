import { Compass, ShieldAlert } from 'lucide-react'
import Button from '../components/common/Button'
import { EmptyState } from '../components/common/States'

export default function ErrorPage({ unauthorized = false }) {
  return (
    <main className="center-screen panel">
      <EmptyState
        icon={unauthorized ? ShieldAlert : Compass}
        title={unauthorized ? 'Access denied' : 'Page not found'}
        description={unauthorized ? 'Your account does not have permission to access this resource.' : 'The page may have moved, or the address may be incorrect.'}
      >
        <Button to="/dashboard">Go to dashboard</Button>
      </EmptyState>
    </main>
  )
}
