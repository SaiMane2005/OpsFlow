import { useEffect, useRef, useState } from 'react'
import { Users } from 'lucide-react'
import { errorMessage, errorStatus } from '../api/client'
import { getPendingUsers, reviewUser } from '../api/resources'
import Button from '../components/common/Button'
import ConfirmationModal from '../components/common/ConfirmationModal'
import PageHeading from '../components/common/PageHeading'
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/common/States'
import { useToast } from '../context/contexts'
import { useResource } from '../hooks/useResource'
import { formatDate } from '../utils/domain'

export default function UserManagementPage() {
  const { data, error, loading, reload } = useResource(getPendingUsers)
  const notify = useToast()
  const [decision, setDecision] = useState(null)
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef(null)

  useEffect(() => () => request.current?.abort(), [])

  function open(user, status) {
    setFailure('')
    setDecision({ user, status })
  }

  async function submit(event) {
    event.preventDefault()
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setFailure('')
    try {
      await reviewUser(decision.user._id, decision.status, controller.signal)
      if (controller.signal.aborted) return
      notify(decision.status === 'APPROVED' ? 'Engineer account approved.' : 'Engineer account rejected.')
      setDecision(null)
      reload()
    } catch (error) {
      if (controller.signal.aborted) return
      if (errorStatus(error) === 409) {
        notify('This account is no longer pending. The queue has been refreshed.', 'error')
        setDecision(null)
        reload()
      } else {
        setFailure(errorMessage(error))
      }
    } finally {
      request.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  const approving = decision?.status === 'APPROVED'
  return (
    <>
      <PageHeading title="User Management" description="Review engineer account requests before granting workspace access." />
      <section className="panel" aria-labelledby="pending-accounts">
        <div className="panel-heading"><h2 id="pending-accounts">Pending accounts</h2></div>
        {loading && <LoadingSkeleton label="Loading account requests" />}
        {error && <ErrorState error={error} retry={reload} />}
        {data && (data.length > 0 ? (
          <div className="table-scroll" role="region" aria-label="Pending engineer accounts" tabIndex={0}>
            <table className="incident-table user-table">
              <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Requested</th><th scope="col">Actions</th></tr></thead>
              <tbody>{data.map((user) => (
                <tr key={user._id}>
                  <td className="incident-cell">{user.name}</td>
                  <td className="assignee-cell">{user.email}</td>
                  <td className="date-cell"><time dateTime={user.createdAt}>{formatDate(user.createdAt)}</time></td>
                  <td><div className="heading-actions">
                    <Button kind="secondary" aria-label={'Reject ' + user.name} onClick={() => open(user, 'REJECTED')}>Reject</Button>
                    <Button aria-label={'Approve ' + user.name} onClick={() => open(user, 'APPROVED')}>Approve</Button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <EmptyState icon={Users} title="No pending accounts" />)}
      </section>
      {decision && <ConfirmationModal
        title={approving ? 'Approve account' : 'Reject account'}
        description={approving
          ? `Grant workspace access to ${decision.user.name} (${decision.user.email})?`
          : `Reject the account request from ${decision.user.name} (${decision.user.email})?`}
        submitLabel={approving ? 'Approve account' : 'Reject account'}
        busy={busy} onClose={() => setDecision(null)} onSubmit={submit}
      >
        {failure && <div className="notice danger" role="alert">{failure}</div>}
      </ConfirmationModal>}
    </>
  )
}
