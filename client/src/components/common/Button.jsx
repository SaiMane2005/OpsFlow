import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Button({ children, to, kind = 'primary', busy = false, disabled, className = '', ...props }) {
  const classes = 'button button-' + kind + ' ' + className
  if (to && !disabled) return <Link to={to} className={classes} {...props}>{children}</Link>
  return (
    <button type="button" className={classes} disabled={busy || disabled} aria-busy={busy || undefined} {...props}>
      {busy && <LoaderCircle className="spin" size={16} aria-hidden="true" />}{children}
    </button>
  )
}
