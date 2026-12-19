import { useEffect, useRef, useState } from 'react'
import { errorMessage, errorStatus } from '../../api/client'
import { updateIncident } from '../../api/resources'
import { useToast } from '../../context/contexts'
import { useEngineers } from '../../hooks/useEngineers'
import { personId } from '../../utils/domain'
import { contentError } from '../../utils/validation'
import ConfirmationModal from '../common/ConfirmationModal'
import { Select, Textarea } from '../common/Fields'
import { ErrorState, LoadingSkeleton } from '../common/States'

const actions = {
  assign: ['Assign engineer', 'Choose the engineer responsible for this incident.'],
  start: ['Start progress', 'Move this incident to In progress so the team can see work has started.'],
  resolve: ['Resolve incident', 'Document the work that restored service before marking this incident resolved.'],
  close: ['Close incident', 'Close this resolved incident. A closed incident cannot be changed.'],
}
const nextStatus = { start: 'IN_PROGRESS', resolve: 'RESOLVED', close: 'CLOSED' }

export default function IncidentActionDialog({ action, incident, onClose, onRefresh }) {
  const notify = useToast()
  const request = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const assigning = action === 'assign'
  const engineers = useEngineers(assigning)
  const assigneeId = personId(incident.assignedTo)
  const selectedId = engineers.data?.some((person) => person._id === assigneeId) ? assigneeId : ''
  const resolving = action === 'resolve'
  const [title, description] = actions[action]

  useEffect(() => () => request.current?.abort(), [])

  async function submit(event) {
    event.preventDefault()
    if (request.current || (assigning && !engineers.data?.length)) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const field = assigning ? 'assignedTo' : 'resolutionNotes'
    const value = fields.get(field)
    const issue = assigning && !value ? 'Select an engineer.' : resolving ? contentError(value, 'resolution notes', 5000) : ''
    setFieldError(issue)
    setError('')
    if (issue) {
      form.elements.namedItem(field).focus()
      return
    }
    const values = assigning ? { assignedTo: value } : { status: nextStatus[action] }
    if (resolving) values.resolutionNotes = value.trim()

    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    try {
      await updateIncident(incident.incidentId, assigning ? 'assign' : 'status', values, controller.signal)
      if (controller.signal.aborted) return
      notify(assigning ? 'Engineer assigned.' : 'Incident status updated.')
      onRefresh()
    } catch (failure) {
      if (controller.signal.aborted) return
      const status = errorStatus(failure)
      if (status === 409 || (status === 403 && !assigning)) {
        notify(status === 409
          ? 'The incident changed before your update. Review the refreshed details before trying again.'
          : errorMessage(failure), 'error')
        onRefresh()
      } else {
        setError(errorMessage(failure))
      }
    } finally {
      request.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <ConfirmationModal title={title} description={description} submitLabel={title} onClose={onClose} onSubmit={submit}
      busy={busy} disabled={assigning && !engineers.data?.length}>
      {error && <div className="notice danger" role="alert">{error}</div>}
      {assigning && (engineers.loading ? <LoadingSkeleton label="Loading engineers" count={1} /> :
        engineers.error ? <ErrorState error={engineers.error} retry={engineers.reload} /> :
        engineers.data?.length ? (
          <Select label="Engineer" name="assignedTo" required defaultValue={selectedId} error={fieldError}>
            <option value="" disabled>Select an engineer</option>
            {engineers.data.map((person) => <option key={person._id} value={person._id}>{person.name} ({person.email})</option>)}
          </Select>
        ) : <p className="muted">There are no engineer accounts to assign.</p>)}
      {resolving && <Textarea label="Resolution notes" name="resolutionNotes" required rows={5} error={fieldError} hint="Describe the fix and how you verified recovery." />}
    </ConfirmationModal>
  )
}
