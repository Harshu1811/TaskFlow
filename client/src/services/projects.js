import api from './api'

export async function fetchProjects(params = {}) {
  const { data } = await api.get('/projects', { params })
  return data.projects
}

export async function createProject(payload) {
  const { data } = await api.post('/projects', payload)
  return data.project
}

export async function updateProject(projectId, payload) {
  const { data } = await api.put(`/projects/${projectId}`, payload)
  return data.project
}

export async function deleteProject(projectId) {
  const { data } = await api.delete(`/projects/${projectId}`)
  return data
}

