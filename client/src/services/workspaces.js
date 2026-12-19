import api from './api'

export async function fetchWorkspaces() {
  const { data } = await api.get('/workspaces')
  return data.workspaces
}

export async function createWorkspace(payload) {
  const { data } = await api.post('/workspaces', payload)
  return data.workspace
}
