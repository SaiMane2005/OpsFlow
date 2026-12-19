import { getEngineers } from '../api/resources'
import { useAuth } from '../context/contexts'
import { useResource } from './useResource'

export function useEngineers(enabled = true) {
  const { user } = useAuth()
  return useResource(enabled && user.role === 'ADMIN' ? getEngineers : null)
}
