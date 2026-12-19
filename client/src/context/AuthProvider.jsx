import { useEffect, useRef, useState } from 'react'
import { advanceSession, errorStatus, listenForExpiredSession } from '../api/client'
import { endSession, getSession, startSession } from '../api/resources'
import { useResource } from '../hooks/useResource'
import { AuthContext } from './contexts'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const busy = useRef(false)
  const restored = useResource(session === null ? getSession : null)

  useEffect(() => listenForExpiredSession(() => {
    setSession({ user: null, expired: true })
  }), [])

  async function authenticate(mode, values) {
    if (busy.current) return
    busy.current = true
    try {
      const user = await startSession(mode, values)
      advanceSession()
      setSession({ user })
    } finally {
      busy.current = false
    }
  }

  async function logout() {
    if (busy.current) return
    busy.current = true
    try {
      await endSession()
      advanceSession()
      setSession({ user: null })
    } finally {
      busy.current = false
    }
  }

  return (
    <AuthContext.Provider value={{
      user: session ? session.user : restored.data,
      expired: session?.expired,
      loading: restored.loading,
      error: errorStatus(restored.error) === 401 ? null : restored.error,
      retry: restored.reload,
      authenticate,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  )
}
