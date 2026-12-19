export const severities = {
  P1: { label: 'Critical', tone: 'red' },
  P2: { label: 'High', tone: 'orange' },
  P3: { label: 'Medium', tone: 'amber' },
  P4: { label: 'Low', tone: 'blue' },
}
export const statuses = {
  OPEN: { label: 'Open', tone: 'blue' },
  IN_PROGRESS: { label: 'In progress', tone: 'purple' },
  RESOLVED: { label: 'Resolved', tone: 'green' },
  CLOSED: { label: 'Closed', tone: 'slate' },
}
export const roleLabel = (role) => role === 'ADMIN' ? 'Administrator' : 'Engineer'
export const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

const shortDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
export function formatDate(value, includeTime = false) {
  return value ? (includeTime ? fullDate : shortDate).format(new Date(value)) : '—'
}

export function personId(person) {
  return typeof person === 'string' ? person : person?._id
}

export function personLabel(person, user, empty = 'Unknown user') {
  if (person == null) return empty
  const id = personId(person)
  if (id === user._id) return user.name + ' (you)'
  return person.name || 'Unknown user'
}

export function incidentActions(incident, user) {
  const admin = user.role === 'ADMIN'
  const canWork = admin || personId(incident.assignedTo) === user._id
  return {
    assign: admin && incident.status !== 'CLOSED',
    start: canWork && incident.status === 'OPEN',
    resolve: canWork && incident.status === 'IN_PROGRESS',
    close: admin && incident.status === 'RESOLVED',
  }
}
