import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import Button from './Button'

export default function ConfirmationModal({ title, description, onClose, onSubmit, submitLabel, busy, disabled, children }) {
  const dialog = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose() }}
    >
      <div className="modal-heading">
        <h2 id={titleId}>{title}</h2>
        <button className="icon-button" aria-label="Close dialog" onClick={onClose} disabled={busy}><X size={19} /></button>
      </div>
      {description && <p id={descriptionId}>{description}</p>}
      <form noValidate onSubmit={onSubmit}>
        {children}
        <div className="form-actions">
          <Button kind="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" busy={busy} disabled={disabled}>{submitLabel}</Button>
        </div>
      </form>
    </dialog>
  )
}
