import { initials, roleLabel } from '../../utils/domain'

export default function UserIdentity({ user }) {
  return (
    <div className="identity">
      <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
      <span className="identity-label"><strong>{user.name}</strong><small>{roleLabel(user.role)}</small></span>
    </div>
  )
}
