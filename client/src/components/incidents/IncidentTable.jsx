import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/contexts'
import { formatDate, personLabel } from '../../utils/domain'
import { SeverityBadge, StatusBadge } from './Badges'

export default function IncidentTable({ incidents, engineers, label = 'Incidents' }) {
  const { user } = useAuth()
  return (
    <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
      <table className="incident-table">
        <caption className="sr-only">{label}</caption>
        <thead><tr>
          <th scope="col">Incident</th><th scope="col">Service</th><th scope="col">Severity</th><th scope="col">Status</th>
          <th scope="col">Assigned engineer</th><th scope="col">Created</th><th scope="col"><span className="sr-only">View</span></th>
        </tr></thead>
        <tbody>{incidents.map((incident) => {
          const to = '/incidents/' + incident.incidentId
          const assignee = personLabel(incident.assignedTo, user, engineers)
          return (
            <tr key={incident._id}>
              <td className="incident-cell"><Link to={to}>{incident.title}</Link><span className="incident-id">{incident.incidentId}</span></td>
              <td>{incident.affectedService}</td>
              <td><SeverityBadge value={incident.severity} /></td>
              <td><StatusBadge value={incident.status} /></td>
              <td className="assignee-cell">{assignee}</td>
              <td className="date-cell"><time dateTime={incident.createdAt}>{formatDate(incident.createdAt)}</time></td>
              <td><Link className="icon-button table-action" to={to} aria-label={'View ' + incident.title}><ArrowUpRight size={18} /></Link></td>
            </tr>
          )
        })}</tbody>
      </table>
    </div>
  )
}
