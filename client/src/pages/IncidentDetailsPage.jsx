import { useCallback, useState } from 'react'
import { ArrowLeft, CircleCheck, FileText, Lock, Play, UserRoundPlus } from 'lucide-react'
import { useParams } from 'react-router-dom'
import { errorStatus } from '../api/client'
import { getIncident } from '../api/resources'
import Button from '../components/common/Button'
import PageHeading from '../components/common/PageHeading'
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/common/States'
import ActivityTimeline from '../components/incidents/ActivityTimeline'
import { SeverityBadge, StatusBadge } from '../components/incidents/Badges'
import IncidentActionDialog from '../components/incidents/IncidentActionDialog'
import { useAuth } from '../context/contexts'
import { useEngineers } from '../hooks/useEngineers'
import { useResource } from '../hooks/useResource'
import { formatDate, incidentActions, personLabel } from '../utils/domain'

function Timestamp({ value }) {
  return value ? <time dateTime={value}>{formatDate(value, true)}</time> : '—'
}

function Details({ id }) {
  const { user } = useAuth()
  const [action, setAction] = useState(null)
  const fetchIncident = useCallback((signal) => getIncident(id, signal), [id])
  const { data: incident, loading, error, reload } = useResource(fetchIncident)
  const engineers = useEngineers(Boolean(incident))

  if (loading) return <div className="panel"><LoadingSkeleton label="Loading incident" /></div>
  if (error && ![400, 404].includes(errorStatus(error))) return <div className="panel"><ErrorState error={error} retry={reload} /></div>
  if (!incident) return (
    <div className="panel"><EmptyState title="Incident not found" description="Check the incident identifier or return to the list.">
      <Button to="/incidents">All incidents</Button>
    </EmptyState></div>
  )

  const available = incidentActions(incident, user)
  const person = (value, fallback) => personLabel(value, user, engineers.data, fallback)
  function refresh() {
    setAction(null)
    reload()
  }

  return (
    <>
      <Button to="/incidents" kind="quiet" className="back-link"><ArrowLeft size={16} /> All incidents</Button>
      <PageHeading title={incident.title} description={<span className="incident-id">{incident.incidentId}</span>}>
        {available.assign && <Button kind="secondary" onClick={() => setAction('assign')}><UserRoundPlus size={16} />{incident.assignedTo ? 'Reassign engineer' : 'Assign engineer'}</Button>}
        {available.start && <Button onClick={() => setAction('start')}><Play size={16} /> Start progress</Button>}
        {available.resolve && <Button onClick={() => setAction('resolve')}><CircleCheck size={16} /> Resolve incident</Button>}
        {available.close && <Button onClick={() => setAction('close')}><Lock size={16} /> Close incident</Button>}
      </PageHeading>
      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel detail-panel">
            <h2><FileText size={19} /> Description</h2>
            <p className="long-text">{incident.description}</p>
          </section>
          <section className="panel detail-panel">
            <h2><CircleCheck size={19} /> Resolution notes</h2>
            {incident.resolutionNotes
              ? <p className="long-text">{incident.resolutionNotes}</p>
              : <p className="muted">No resolution notes recorded.</p>}
          </section>
          <ActivityTimeline history={incident.activityHistory} person={person} />
        </div>
        <section className="panel detail-panel properties">
          <h2>Incident details</h2>
          <dl>
            <div><dt>Severity</dt><dd><SeverityBadge value={incident.severity} /></dd></div>
            <div><dt>Status</dt><dd><StatusBadge value={incident.status} /></dd></div>
            <div><dt>Affected service</dt><dd>{incident.affectedService}</dd></div>
            <div><dt>Reported by</dt><dd>{person(incident.reportedBy)}</dd></div>
            <div><dt>Assigned engineer</dt><dd>{person(incident.assignedTo)}</dd></div>
            <div><dt>Created</dt><dd><Timestamp value={incident.createdAt} /></dd></div>
            <div><dt>Updated</dt><dd><Timestamp value={incident.updatedAt} /></dd></div>
            {incident.resolvedAt && <div><dt>Resolved</dt><dd><Timestamp value={incident.resolvedAt} /></dd></div>}
            {incident.closedAt && <div><dt>Closed</dt><dd><Timestamp value={incident.closedAt} /></dd></div>}
          </dl>
        </section>
      </div>
      {action && <IncidentActionDialog action={action} incident={incident} engineers={engineers} onClose={() => setAction(null)} onRefresh={refresh} />}
    </>
  )
}

export default function IncidentDetailsPage() {
  const { id } = useParams()
  return <Details key={id} id={id} />
}
