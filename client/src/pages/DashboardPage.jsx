import { ArrowRight, CircleAlert, CircleCheck, CircleDot, Layers, Lock, Plus, Timer, UserRound } from 'lucide-react'
import { getStats } from '../api/resources'
import Button from '../components/common/Button'
import PageHeading from '../components/common/PageHeading'
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/common/States'
import Distribution from '../components/dashboard/Distribution'
import StatCard from '../components/dashboard/StatCard'
import IncidentTable from '../components/incidents/IncidentTable'
import { useEngineers } from '../hooks/useEngineers'
import { useResource } from '../hooks/useResource'
import { severities, statuses } from '../utils/domain'

const metrics = [
  ['total', 'Total incidents', Layers, 'blue'],
  ['open', 'Open', CircleDot, 'blue'],
  ['inProgress', 'In progress', Timer, 'purple'],
  ['resolved', 'Resolved', CircleCheck, 'green'],
  ['closed', 'Closed', Lock, 'slate'],
  ['critical', 'Critical', CircleAlert, 'red'],
  ['assignedToMe', 'Assigned to me', UserRound, 'blue'],
]
const statusKeys = { OPEN: 'open', IN_PROGRESS: 'inProgress', RESOLVED: 'resolved', CLOSED: 'closed' }

export default function DashboardPage() {
  const { data, error, loading, reload } = useResource(getStats)
  const engineers = useEngineers()
  return (
    <>
      <PageHeading title="Dashboard" description="Monitor incident volume, severity, and ownership across services.">
        <Button to="/incidents/new"><Plus size={17} /> Create incident</Button>
      </PageHeading>
      {loading && <section className="panel"><LoadingSkeleton label="Loading dashboard" count={6} /></section>}
      {error && <section className="panel"><ErrorState error={error} retry={reload} /></section>}
      {data && <>
        <section className="stats-grid" aria-label="Incident metrics">
          {metrics.map(([key, label, icon, tone]) => <StatCard key={key} label={label} value={data[key]} icon={icon} tone={tone} />)}
        </section>
        <div className="chart-grid">
          <Distribution title="Severity distribution" rows={Object.entries(severities).map(([key, item]) => ({
            ...item, label: key + ' · ' + item.label, count: data.severityDistribution[key],
          }))} />
          <Distribution title="Status distribution" stacked rows={Object.entries(statuses).map(([key, item]) => ({
            ...item, count: data[statusKeys[key]],
          }))} />
        </div>
        <section className="panel">
          <div className="panel-heading">
            <h2>Recent incidents</h2>
            <Button kind="quiet" to="/incidents">View all incidents <ArrowRight size={16} /></Button>
          </div>
          {data.recentIncidents.length
            ? <IncidentTable incidents={data.recentIncidents} engineers={engineers.data} label="Recent incidents" />
            : <EmptyState title="No incidents yet" description="Reported incidents will appear here." />}
        </section>
      </>}
    </>
  )
}
