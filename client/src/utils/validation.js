// Mirrors the backend's default Zod email format and UTF-8 password limit.
const emailPattern = /^(?!\.)(?!.*\.\.)([a-z0-9_'+\-.]*)[a-z0-9_+-]@([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i
export function validateAuth(values, register) {
  const errors = {}
  if (register && (!values.name.trim() || values.name.trim().length > 100)) {
    errors.name = 'Enter a name between 1 and 100 characters.'
  }
  if (values.email.trim().length > 254 || !emailPattern.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }
  if (!values.password) errors.password = 'Enter your password.'
  else if (register && values.password.length < 12) errors.password = 'Use at least 12 characters.'
  else if (new TextEncoder().encode(values.password).length > 72) errors.password = 'Use at most 72 UTF-8 bytes.'
  if (register && (!values.confirm || values.confirm !== values.password)) errors.confirm = 'Enter the same password again.'
  return errors
}

export function contentError(value, label, max) {
  if (!value.trim()) return 'Enter ' + label + '.'
  if (value.trim().length > max) return 'Use at most ' + max + ' characters.'
  return ''
}
