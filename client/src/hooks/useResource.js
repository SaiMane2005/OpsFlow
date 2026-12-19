import { useCallback, useEffect, useState } from 'react'

// Keep the request callback stable for the lifetime of its query.
export function useResource(request) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const reload = useCallback(() => setRevision((value) => value + 1), [])

  useEffect(() => {
    if (!request) return
    const controller = new AbortController()
    request(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ request, revision, data })
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ request, revision, error })
      },
    )
    return () => controller.abort()
  }, [request, revision])

  const current = result?.request === request && result.revision === revision ? result : null
  return { data: current?.data, error: current?.error, loading: Boolean(request && !current), reload }
}
