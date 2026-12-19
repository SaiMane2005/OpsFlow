import api from './client'

async function data(request) {
  return (await request).data.data
}

export const getSession = (signal) => data(api.get('/auth/me', { signal, sessionRequest: true }))
export const startSession = (mode, values) => data(api.post('/auth/' + mode, values, { sessionRequest: true }))
export const endSession = () => api.post('/auth/logout', null, { sessionRequest: true })
export const getStats = (signal) => data(api.get('/dashboard/stats', { signal }))
export const getEngineers = (signal) => data(api.get('/users', { signal }))
export const listIncidents = async (params, signal) => (await api.get('/incidents', { params, signal })).data
export const getIncident = (id, signal) => data(api.get('/incidents/' + encodeURIComponent(id), { signal }))
export const createIncident = (values, signal) => data(api.post('/incidents', values, { signal }))
export const updateIncident = (id, action, values, signal) =>
  data(api.patch('/incidents/' + encodeURIComponent(id) + '/' + action, values, { signal }))
