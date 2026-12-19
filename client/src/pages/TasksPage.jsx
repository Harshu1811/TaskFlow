import { useCallback, useEffect, useMemo, useState } from 'react'
import { CirclePlus, Search, Trash2 } from 'lucide-react'
import { fetchProjects } from '../services/projects'
import { createTask, deleteTask, fetchTasks, updateTask } from '../services/tasks'
import useWorkspaces from '../context/useWorkspaces'
import useAuth from '../context/useAuth'
import TaskDialog from '../components/TaskDialog'

const statuses = [
  ['todo', 'To do'],
  ['in-progress', 'In progress'],
  ['review', 'Review'],
  ['completed', 'Completed'],
]

export default function TasksPage() {
  const { currentWorkspace } = useWorkspaces()
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState('')
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [priority, setPriority] = useState('all')
  const [assignee, setAssignee] = useState('all')
  const [editing, setEditing] = useState(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!currentWorkspace) return undefined

    let active = true
    Promise.all([
      fetchProjects({ workspaceId: currentWorkspace._id }),
      fetchTasks({ workspaceId: currentWorkspace._id }),
    ])
      .then(([projectResults, taskResults]) => {
        if (!active) return
        setProjects(projectResults)
        setTasks(taskResults)
        setError('')
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load tasks.')
      })
      .finally(() => {
        if (active) setLoadedWorkspaceId(currentWorkspace._id)
      })

    return () => { active = false }
  }, [currentWorkspace, refreshKey])
  const loading = Boolean(currentWorkspace && loadedWorkspaceId !== currentWorkspace._id)

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const matchesText = `${task.title} ${task.description || ''}`.toLowerCase().includes(search.toLowerCase())
    return matchesText
      && (status === 'all' || task.status === status)
      && (priority === 'all' || task.priority === priority)
      && (assignee === 'all' || task.assignee?._id === assignee)
  }), [tasks, search, status, priority, assignee])

  const allMembers = useMemo(() => {
    const members = new Map()
    projects.forEach((project) => {
      project.members?.forEach((member) => members.set(member._id, member))
    })
    return [...members.values()]
  }, [projects])

  const manageableProjects = useMemo(
    () => projects.filter((project) => String(project.owner?._id || project.owner) === String(user?.id)),
    [projects, user],
  )
  const taskPermissions = (task) => {
    const project = task?.project
    const canManage = String(project?.owner?._id || project?.owner) === String(user?.id)
      || (user?.role === 'admin' && String(project?.workspace?.owner?._id || project?.workspace?.owner) === String(user?.id))
    return {
      canManage,
      canChangeStatus: canManage || String(task?.assignee?._id || task?.assignee) === String(user?.id),
    }
  }

  const refresh = useCallback(() => setRefreshKey((key) => key + 1), [])

  const saveTask = async (payload) => {
    setSaving(true)
    setFormError('')
    try {
      if (editing?._id) {
        const updates = { ...payload }
        delete updates.projectId
        await updateTask(editing._id, updates)
      } else {
        await createTask(payload)
      }
      setEditing(null)
      refresh()
    } catch (requestError) {
      setFormError(requestError.response?.data?.message || 'Could not save this task.')
    } finally {
      setSaving(false)
    }
  }

  const removeTask = async (task) => {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return
    try {
      await deleteTask(task._id)
      setTasks((current) => current.filter(({ _id }) => _id !== task._id))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not delete this task.')
    }
  }

  if (!currentWorkspace) {
    return <section className="empty-panel"><h2>No active workspace</h2><p>Choose an assigned workspace to view its tasks.</p></section>
  }

  return (
    <div className="tasks-page">
      <div className="page-heading">
        <div><div className="eyebrow">WORK MANAGEMENT · {currentWorkspace.name.toUpperCase()}</div><h1>Tasks</h1><p>Keep the next steps visible and the work moving.</p></div>
        <button className="primary-button heading-action" type="button" onClick={() => { setEditing({}); setFormError('') }} disabled={manageableProjects.length === 0}><CirclePlus size={16} /> New task</button>
      </div>

      <section className="content-card task-list-card">
        <div className="task-toolbar">
          <label className="search-field"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks" aria-label="Search tasks" /></label>
          <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{statuses.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>
          <select aria-label="Filter by priority" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="all">All priorities</option>{['low', 'medium', 'high', 'urgent'].map((value) => <option value={value} key={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select>
          <select aria-label="Filter by assignee" value={assignee} onChange={(event) => setAssignee(event.target.value)}><option value="all">All assignees</option>{allMembers.map((member) => <option value={member._id} key={member._id}>{member.name}</option>)}</select>
          <span className="quiet-label">{visibleTasks.length} tasks</span>
        </div>

        {error && <div className="inline-error" role="alert">{error}<button type="button" className="text-button" onClick={refresh}>Retry</button></div>}
        {loading ? <div className="chart-placeholder">Loading tasks…</div> : visibleTasks.length === 0 ? (
          <div className="empty-panel project-empty"><div className="empty-icon"><CirclePlus size={21} /></div><h2>{search || status !== 'all' || priority !== 'all' || assignee !== 'all' ? 'No matching tasks' : 'Make your next move a task'}</h2><p>{projects.length ? (manageableProjects.length ? 'Add a task to give your project a clear next step.' : 'You can update tasks assigned to you; a project manager can create new tasks.') : 'Create a project first, then tasks can be assigned to it.'}</p></div>
        ) : (
          <div className="task-table-wrap">
            <table className="task-table">
              <thead><tr><th>Task</th><th>Project</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due date</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {visibleTasks.map((task) => (
                  <tr key={task._id}>
                    <td><button className="task-title-button" type="button" onClick={() => { setEditing(task); setFormError('') }}>{task.title}</button>{task.description && <small className="task-description-cell">{task.description}</small>}</td>
                    <td>{task.project?.name || '—'}</td>
                    <td><span className="status-pill" data-status={task.status === 'todo' ? 'planning' : task.status === 'completed' ? 'completed' : task.status === 'review' ? 'on-hold' : 'active'}>{task.status.replace('-', ' ')}</span></td>
                    <td><span className="priority-pill" data-priority={task.priority}>{task.priority}</span></td>
                    <td>{task.assignee?.name || <span className="quiet-label">Unassigned</span>}</td>
                    <td>{task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}</td>
                    <td><button className="icon-button danger-icon" type="button" aria-label={`Delete ${task.title}`} disabled={user?.role !== 'admin' && task.createdBy?._id !== user?._id} onClick={() => removeTask(task)}><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing !== null && <TaskDialog task={editing?._id ? editing : null} projects={editing?._id ? projects : manageableProjects} onClose={() => setEditing(null)} onSave={saveTask} saving={saving} error={formError} {...(editing?._id ? taskPermissions(editing) : {})} />}
    </div>
  )
}
