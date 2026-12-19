import api from './api.js'

export async function fetchTasks(params = {}) {
  const { data } = await api.get('/tasks', { params })
  return data.tasks
}

export async function createTask(payload) {
  const { data } = await api.post('/tasks', payload)
  return data.task
}

export async function saveTask(taskId, payload, request = api.request.bind(api)) {
  if (taskId === 'undefined' || taskId === 'null') {
    throw new Error('A valid task ID is required when editing a task')
  }

  const config = taskId
    ? { method: 'put', url: `/tasks/${taskId}`, data: payload }
    : { method: 'post', url: '/tasks', data: payload }
  const { data } = await request(config)
  return data.task
}

export async function updateTask(taskId, payload) {
  if (typeof taskId !== 'string' || !taskId.trim() || taskId === 'undefined' || taskId === 'null') {
    throw new Error('A valid task ID is required to update a task')
  }

  const { data } = await api.put(`/tasks/${taskId}`, payload)
  return data.task
}

export async function deleteTask(taskId) {
  const { data } = await api.delete(`/tasks/${taskId}`)
  return data
}

export async function addTaskComment(taskId, body) {
  const { data } = await api.post(`/tasks/${taskId}/comments`, { body })
  return data.comment
}
