import { useCallback, useEffect, useState } from 'react'
import { CalendarDays, CirclePlus, Pencil, Search, Trash2, X } from 'lucide-react'
import { createProject, deleteProject, fetchProjects, updateProject } from '../services/projects'
import useWorkspaces from '../context/useWorkspaces'
import useAuth from '../context/useAuth'

const initialForm = {
  name: '',
  description: '',
  status: 'planning',
  priority: 'medium',
  startDate: '',
  dueDate: '',
}

function ProjectForm({ project, onCancel, onSave, saving, error }) {
  const [form, setForm] = useState(() => project ? {
    name: project.name || '',
    description: project.description || '',
    status: project.status || 'planning',
    priority: project.priority || 'medium',
    startDate: project.startDate?.slice(0, 10) || '',
    dueDate: project.dueDate?.slice(0, 10) || '',
  } : initialForm)

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!form.name.trim()) return
    onSave({
      ...form,
      name: form.name.trim(),
      startDate: form.startDate || null,
      dueDate: form.dueDate || null,
    })
  }

  return (
    <div className="modal-backdrop">
      <section className="project-modal" role="dialog" aria-modal="true" aria-labelledby="project-dialog-title">
        <div className="modal-heading">
          <div><div className="eyebrow">{project ? 'PROJECT SETTINGS' : 'NEW WORK'}</div><h2 id="project-dialog-title">{project ? 'Edit project' : 'Create a project'}</h2></div>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onCancel}><X size={18} /></button>
        </div>
        <form className="project-form" onSubmit={handleSubmit}>
          <label className="form-wide"><span>Project name</span><input name="name" value={form.name} onChange={handleChange} maxLength={100} placeholder="e.g. Website redesign" required autoFocus /></label>
          <label className="form-wide"><span>Description</span><textarea name="description" value={form.description} onChange={handleChange} maxLength={1000} rows={3} placeholder="What will this project accomplish?" /></label>
          <label><span>Status</span><select name="status" value={form.status} onChange={handleChange}><option value="planning">Planning</option><option value="active">Active</option><option value="completed">Completed</option><option value="on-hold">On hold</option></select></label>
          <label><span>Priority</span><select name="priority" value={form.priority} onChange={handleChange}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
          <label><span>Start date</span><input type="date" name="startDate" value={form.startDate} onChange={handleChange} /></label>
          <label><span>Due date</span><input type="date" name="dueDate" value={form.dueDate} onChange={handleChange} /></label>
          {error && <p className="form-error form-wide" role="alert">{error}</p>}
          <div className="modal-actions form-wide">
            <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
            <button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : project ? 'Save changes' : 'Create project'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default function ProjectsPage() {
  const { currentWorkspace, loading: workspaceLoading } = useWorkspaces()
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [loadedWorkspaceId, setLoadedWorkspaceId] = useState('')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!currentWorkspace) return undefined

    let active = true
    fetchProjects({ workspaceId: currentWorkspace._id })
      .then((results) => {
        if (!active) return
        setProjects(results)
        setError('')
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load projects.')
      })
      .finally(() => {
        if (active) setLoadedWorkspaceId(currentWorkspace._id)
      })

    return () => { active = false }
  }, [currentWorkspace, refreshKey])

  const loadProjects = useCallback(() => {
    setLoadedWorkspaceId('')
    setRefreshKey((key) => key + 1)
  }, [])
  const loading = Boolean(currentWorkspace && loadedWorkspaceId !== currentWorkspace._id)

  const filteredProjects = projects.filter((project) => {
    const matchesSearch = `${project.name} ${project.description}`.toLowerCase().includes(search.toLowerCase())
    return matchesSearch && (statusFilter === 'all' || project.status === statusFilter)
  })

  const handleSave = async (form) => {
    setSaving(true)
    setFormError('')
    try {
      const payload = { ...form, workspaceId: currentWorkspace._id }
      if (editing?._id) await updateProject(editing._id, payload)
      else await createProject(payload)
      setEditing(null)
      loadProjects()
    } catch (requestError) {
      setFormError(requestError.response?.data?.message || 'Could not save this project.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete “${project.name}”? This cannot be undone.`)) return
    setError('')
    try {
      await deleteProject(project._id)
      setProjects((current) => current.filter(({ _id }) => _id !== project._id))
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not delete this project.')
    }
  }

  const canManageProjects = user?.role === 'admin'
    && String(currentWorkspace.owner?._id || currentWorkspace.owner) === String(user.id)

  if (workspaceLoading) return <div className="page-loading"><span className="spinner" /> Loading workspace…</div>
  if (!currentWorkspace) {
    return <section className="empty-panel"><h2>No active workspace</h2><p>Choose an assigned workspace to view its projects.</p></section>
  }

  return (
    <div className="projects-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PROJECTS · {currentWorkspace.name.toUpperCase()}</div>
          <h1>Projects</h1>
          <p>Plan and track your team’s work from one place.</p>
        </div>
        {canManageProjects && (
          <button className="primary-button heading-action" type="button" onClick={() => { setEditing({}); setFormError('') }}>
            <CirclePlus size={16} /> New project
          </button>
        )}
      </div>

      <section className="content-card project-list-card">
        <div className="project-toolbar">
          <label className="search-field">
            <Search size={16} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" aria-label="Search projects" />
          </label>
          <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="on-hold">On hold</option>
          </select>
          <span className="quiet-label">{filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'}</span>
        </div>

        {error && <div className="inline-error" role="alert">{error} <button type="button" className="text-button" onClick={loadProjects}>Retry</button></div>}
        {loading ? <div className="chart-placeholder">Loading projects…</div> : filteredProjects.length === 0 ? (
          <div className="empty-panel project-empty">
            <div className="empty-icon"><CirclePlus size={21} /></div>
            <h2>{search || statusFilter !== 'all' ? 'No matching projects' : 'A fresh space for your next big thing'}</h2>
            <p>{search || statusFilter !== 'all' ? 'Try another search or status filter.' : 'Create a project to give your team a shared goal and clear next steps.'}</p>
            {canManageProjects && !search && statusFilter === 'all' && (
              <button className="secondary-button" type="button" onClick={() => { setEditing({}); setFormError('') }}>Create first project</button>
            )}
          </div>
        ) : (
          <div className="project-grid">
            {filteredProjects.map((project) => (
              <article className="project-card" key={project._id}>
                <div className="project-card-top">
                  <span className="project-avatar">{project.name.slice(0, 1).toUpperCase()}</span>
                  <span className="priority-pill" data-priority={project.priority}>{project.priority}</span>
                  {canManageProjects && (
                    <div className="project-actions">
                      <button className="icon-button" type="button" aria-label={`Edit ${project.name}`} onClick={() => { setEditing(project); setFormError('') }}><Pencil size={15} /></button>
                      <button className="icon-button danger-icon" type="button" aria-label={`Delete ${project.name}`} onClick={() => handleDelete(project)}><Trash2 size={15} /></button>
                    </div>
                  )}
                </div>
                <h2>{project.name}</h2>
                <p className="project-description">{project.description || 'No description provided.'}</p>
                <div className="project-card-footer">
                  <span className="status-pill" data-status={project.status}>{project.status.replace('-', ' ')}</span>
                  <span className="due-date"><CalendarDays size={14} />{project.dueDate ? new Date(project.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'No due date'}</span>
                </div>
                <div className="project-members">
                  <span className="avatar-stack">
                    {(project.members || []).slice(0, 4).map((member) => (
                      <span className="tiny-avatar" title={member.name} key={member._id}>{member.name?.[0]?.toUpperCase()}</span>
                    ))}
                  </span>
                  <span>{project.members?.length || 0} members</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {editing !== null && (
        <ProjectForm
          project={editing?._id ? editing : null}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
          saving={saving}
          error={formError}
        />
      )}
    </div>
  )
}
