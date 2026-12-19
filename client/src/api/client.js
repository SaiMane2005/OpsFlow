import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  withCredentials: true,
  timeout: 12000,
})

let sessionVersion = 0
export const advanceSession = () => { sessionVersion += 1 }

api.interceptors.request.use((config) => {
  config.sessionVersion = sessionVersion
  if (['post', 'patch', 'put', 'delete'].includes(config.method)) {
    config.headers.set('X-CSRF-Protection', '1')
  }
  return config
})

export function listenForExpiredSession(onExpired) {
  const listener = api.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401 && !error.config?.sessionRequest
      && error.config?.sessionVersion === sessionVersion) {
      advanceSession()
      onExpired()
    }
    return Promise.reject(error)
  })
  return () => api.interceptors.response.eject(listener)
}

export const errorStatus = (error) => error?.response?.status

export function errorMessage(error) {
  if (!error.response) return 'Could not reach the OpsFlow API. Check the connection and try again.'
  return error.response.data?.message || 'Something went wrong. Please try again.'
}

export default api
