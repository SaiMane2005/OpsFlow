import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Send } from 'lucide-react'
import { errorMessage } from '../api/client'
import { createIncident } from '../api/resources'
import Button from '../components/common/Button'
import { Input, Select, Textarea } from '../components/common/Fields'
import PageHeading from '../components/common/PageHeading'
import { useToast } from '../context/contexts'
import { severities } from '../utils/domain'
import { contentError } from '../utils/validation'

export default function CreateIncidentPage() {
  const navigate = useNavigate()
  const notify = useToast()
  const request = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState({})

  useEffect(() => () => request.current?.abort(), [])

  async function submit(event) {
    event.preventDefault()
    if (request.current) return
    const form = event.currentTarget
    const input = Object.fromEntries(new FormData(form))
    const issues = {
      title: contentError(input.title, 'a title', 150),
      affectedService: contentError(input.affectedService, 'an affected service', 100),
      description: contentError(input.description, 'a description', 5000),
      severity: Object.hasOwn(severities, input.severity) ? '' : 'Select a severity.',
    }
    setFields(issues)
    setError('')
    const invalid = Object.keys(issues).find((key) => issues[key])
    if (invalid) {
      form.elements.namedItem(invalid).focus()
      return
    }
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    try {
      const values = Object.fromEntries(Object.entries(input).map(([name, value]) => [name, value.trim()]))
      const incident = await createIncident(values, controller.signal)
      if (controller.signal.aborted) return
      notify('Incident created.')
      navigate('/incidents/' + incident.incidentId, { replace: true })
    } catch (failure) {
      if (!controller.signal.aborted) setError(errorMessage(failure))
    } finally {
      request.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <>
      <PageHeading title="Create Incident" description="Report a service disruption so the team can investigate and respond." />
      <section className="panel form-panel">
        <div className="panel-heading"><h2>Incident information</h2></div>
        <form noValidate onSubmit={submit} className="form-stack padded-form">
          {error && <div className="notice danger" role="alert">{error}</div>}
          <Input label="Incident title" name="title" placeholder="Example: Checkout requests timing out" required
            hint="Summarize the issue in up to 150 characters." error={fields.title} />
          <div className="form-grid">
            <Input label="Affected service" name="affectedService" placeholder="Example: Checkout API" required
              hint="Enter the service or system experiencing the issue." error={fields.affectedService} />
            <Select label="Severity" name="severity" defaultValue="" required hint="Choose the priority that reflects the impact." error={fields.severity}>
              <option value="" disabled>Select severity</option>
              {Object.entries(severities).map(([key, item]) => <option key={key} value={key}>{key} - {item.label}</option>)}
            </Select>
          </div>
          <Textarea label="Description" name="description" rows={7} required
            hint="Include the impact, when it started, and anything already investigated. Maximum 5,000 characters." error={fields.description} />
          <div className="form-actions">
            <Button to="/incidents" kind="secondary" disabled={busy}>Cancel</Button>
            <Button type="submit" busy={busy}>{!busy && <Send size={16} />}{busy ? 'Creating…' : 'Create incident'}</Button>
          </div>
        </form>
      </section>
    </>
  )
}
