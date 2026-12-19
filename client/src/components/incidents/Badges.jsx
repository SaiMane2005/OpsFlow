import { severities, statuses } from '../../utils/domain'

export function SeverityBadge({ value }) {
  const severity = severities[value]
  return <span className={'badge tone-' + severity.tone}><span className="badge-dot" />{value} · {severity.label}</span>
}

export function StatusBadge({ value }) {
  const status = statuses[value]
  return <span className={'badge tone-' + status.tone}><span className="badge-dot" />{status.label}</span>
}
