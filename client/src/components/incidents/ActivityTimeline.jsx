import { ArrowRight, CirclePlus, History, UserRoundPlus } from 'lucide-react'
import { formatDate, statuses } from '../../utils/domain'

export default function ActivityTimeline({ history, person }) {
  const ordered = [...history].sort((left, right) => new Date(left.at) - new Date(right.at))
  return (
    <section className="panel detail-panel">
      <h2><History size={19} /> Activity timeline</h2>
      {ordered.length === 0 && <p className="muted">No activity recorded.</p>}
      <ol className="timeline">
        {ordered.map((event, index) => {
          const assigned = event.type === 'ASSIGNED'
          const created = event.type === 'CREATED'
          const Icon = created ? CirclePlus : assigned ? UserRoundPlus : ArrowRight
          return (
            <li key={event.at + '-' + index}>
              <span className="timeline-icon"><Icon size={16} aria-hidden="true" /></span>
              <div>
                <h3>{created ? 'Incident reported' : assigned ? 'Engineer assigned' : 'Status changed'}</h3>
                <p>{person(event.actor, 'Unknown user')} · <time dateTime={event.at}>{formatDate(event.at, true)}</time></p>
                {assigned && <p>{person(event.previousAssignee)} → {person(event.assignee)}</p>}
                {!assigned && !created && <p>{statuses[event.previousStatus]?.label} → {statuses[event.status]?.label}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
