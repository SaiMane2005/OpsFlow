import { useId } from 'react'
import { ChevronDown } from 'lucide-react'

function Field({ as: Control, label, hint, error, accessory, id: providedId, ...props }) {
  const generatedId = useId()
  const id = providedId || generatedId
  const description = [hint && id + '-hint', error && id + '-error'].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label htmlFor={id}>{label}{props.required && <span className="required" aria-hidden="true"> *</span>}</label>
      <div className={'control-wrap' + (accessory ? ' has-accessory' : '')}>
        <Control {...props} id={id} className="control" aria-invalid={error ? true : undefined} aria-describedby={description || undefined} />
        {accessory && <span className="field-accessory">{accessory}</span>}
      </div>
      {hint && <small id={id + '-hint'}>{hint}</small>}
      {error && <small className="field-error" id={id + '-error'}>{error}</small>}
    </div>
  )
}

export function Input(props) {
  return <Field as="input" {...props} />
}

export function Select(props) {
  return <Field as="select" accessory={<ChevronDown size={16} aria-hidden="true" />} {...props} />
}

export function Textarea(props) {
  return <Field as="textarea" {...props} />
}
