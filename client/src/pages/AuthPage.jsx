import { useRef, useState } from 'react'
import { ArrowRight, CheckCircle2, CircleDot, Eye, EyeOff, Timer } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { registerAccount } from '../api/resources'
import Button from '../components/common/Button'
import { Input } from '../components/common/Fields'
import Brand from '../components/layout/Brand'
import { useAuth } from '../context/contexts'
import { validateAuth } from '../utils/validation'

function PasswordField({ label, ...props }) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <Input {...props} label={label} type={visible ? 'text' : 'password'} required accessory={
      <button type="button" className="icon-button" aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()} onClick={() => setVisible(!visible)}>
        <Icon size={18} aria-hidden="true" />
      </button>
    } />
  )
}

export default function AuthPage({ register = false }) {
  const { authenticate, expired } = useAuth()
  const location = useLocation()
  const form = useRef(null)
  const submitting = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState({})
  const [registered, setRegistered] = useState(false)
  const action = register ? 'Create account' : 'Sign in'

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    const input = Object.fromEntries(new FormData(event.currentTarget))
    const issues = validateAuth(input, register)
    setFields(issues)
    setError('')
    const invalid = Object.keys(issues)[0]
    if (invalid) {
      form.current.elements.namedItem(invalid).focus()
      return
    }
    submitting.current = true
    setBusy(true)
    const credentials = { email: input.email.trim().toLowerCase(), password: input.password }
    try {
      if (register) {
        await registerAccount({ ...credentials, name: input.name.trim() })
        setRegistered(true)
      } else {
        await authenticate(credentials)
      }
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      <section className="auth-aside">
        <Brand />
        <div className="auth-aside-content">
          <h2>Incident response, in one workspace.</h2>
          <p>Track service disruptions, coordinate ownership, and document how incidents are resolved.</p>
          <div className="auth-workflow" aria-label="Incident response workflow">
            <span><CircleDot size={17} /> Report</span><ArrowRight size={15} aria-hidden="true" />
            <span><Timer size={17} /> Respond</span><ArrowRight size={15} aria-hidden="true" />
            <span><CheckCircle2 size={17} /> Resolve</span>
          </div>
        </div>
        <span className="auth-caption">Incident Management &amp; Resolution</span>
      </section>
      <section className="auth-main">
        <div className="auth-form">
          <div className="auth-mobile-brand"><Brand /></div>
          <h1>{registered ? 'Request submitted' : register ? 'Create your account' : 'Sign in to OpsFlow'}</h1>
          {registered
            ? <div className="notice" role="status">Your account is pending administrator approval. You can sign in after your request is approved.</div>
            : <p>{register ? 'Request an engineer account.' : 'Access your incident management workspace.'}</p>}
          {!register && expired && <div className="notice" role="status">Your session expired. Sign in to continue.</div>}
          {error && <div className="notice danger" role="alert">{error}</div>}
          {!registered && <form noValidate onSubmit={submit} ref={form} className="form-stack">
            {register && <Input label="Full name" name="name" autoComplete="name" placeholder="Jane Smith" required error={fields.name} />}
            <Input label="Email address" type="email" name="email" autoComplete="email" placeholder="you@example.com" required error={fields.email} />
            <PasswordField label="Password" name="password" autoComplete={register ? 'new-password' : 'current-password'} error={fields.password}
              hint={register ? 'At least 12 characters and at most 72 UTF-8 bytes. Some characters use more than one byte.' : undefined} />
            {register && <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" error={fields.confirm} />}
            <Button type="submit" busy={busy} className="auth-submit">{busy ? (register ? 'Creating account…' : 'Signing in…') : action}</Button>
          </form>}
          <p className="auth-switch">
            {!registered && (register ? 'Already have an account? ' : 'New to OpsFlow? ')}
            {busy ? <span>{register ? 'Sign in' : 'Create an account'}</span> : (
              <Link to={register ? '/login' : '/register'} state={location.state}>{register ? 'Sign in' : 'Create an account'}</Link>
            )}
          </p>
        </div>
      </section>
    </main>
  )
}
