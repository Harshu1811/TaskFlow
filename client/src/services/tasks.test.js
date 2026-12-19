import assert from 'node:assert/strict'
import test from 'node:test'
import { saveTask } from './tasks.js'

test('creating a task sends POST /tasks without requiring an ID', async () => {
  const payload = { title: 'Ship task creation', projectId: 'project-123' }
  let requestConfig

  const result = await saveTask(undefined, payload, async (config) => {
    requestConfig = config
    return { data: { task: { _id: 'task-456' } } }
  })

  assert.equal(requestConfig.method, 'post')
  assert.equal(requestConfig.url, '/tasks')
  assert.equal(requestConfig.data, payload)
  assert.deepEqual(result, { _id: 'task-456' })
})

test('editing a task sends PUT /tasks/:id using the provided ID', async () => {
  const payload = { title: 'Update task title' }
  let requestConfig

  await saveTask('task-123', payload, async (config) => {
    requestConfig = config
    return { data: { task: { _id: 'task-123' } } }
  })

  assert.equal(requestConfig.method, 'put')
  assert.equal(requestConfig.url, '/tasks/task-123')
  assert.equal(requestConfig.data, payload)
})

test('editing rejects a stringified missing task ID', async () => {
  await assert.rejects(
    saveTask('undefined', { title: 'Do not update an invalid ID' }, async () => {
      assert.fail('No request should be sent for an invalid edit ID')
    }),
    /valid task ID is required/,
  )
})
