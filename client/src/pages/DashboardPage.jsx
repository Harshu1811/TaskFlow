import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BriefcaseBusiness, CheckCircle2, CircleDashed, Clock3, Plus, Users } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Link } from 'react-router-dom'
import { fetchProjects } from '../services/projects'
import { fetchTasks } from '../services/tasks'
import useWorkspaces from '../context/useWorkspaces'
import useAuth from '../context/useAuth'

const statusNames = {
  todo: 'To do',
  'in-progress': 'In progress',
  review: 'In review',
  completed: 'Completed',
}
const statusColors = {
  todo: '#aab4c7',
  'in-progress': '#6685ee',
  review: '#d8a348',
  completed: '#4eb68c',
}
const priorityColors = {
  low: '#7fc8a8',
  medium: '#6984e8',
  high: '#e5a545',
  urgent: '#dc6873',
}

function WorkspaceSetup() {
  const { addWorkspace } = useWorkspaces()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (name.trim().length < 2) {
      setError('Workspace name must be at least 2 characters.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await addWorkspace({ name: name.trim(), description: description.trim() })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not create workspace.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="setup-card">
      <div className="setup-icon"><Users size={20} /></div>
      <div>
        <div className="eyebrow">GET YOUR TEAM STARTED</div>
        <h2>Create a workspace</h2>
        <p>Workspaces bring your team and projects together.</p>
        <form className="workspace-create-form" onSubmit={handleSubmit}>
          <label>
            <span>Workspace name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Product team" required />
          </label>
          <label>
            <span>Description <small>(optional)</small></span>
            <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What is this workspace for?" />
          </label>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button className="primary-button setup-submit" type="submit" disabled={saving}>
            {saving ? 'Creating…' : <><Plus size={16} /> Create workspace</>}
          </button>
        </form>
      </div>
    </section>
  )
}

function EmptyWorkspace() {
  const { user } = useAuth()
  if (user?.role === 'admin') return <WorkspaceSetup />

  return (
    <section className="empty-panel">
      <div className="empty-icon"><BriefcaseBusiness size={22} /></div>
      <h2>No workspace assigned yet</h2>
      <p>Ask a workspace administrator to add you to their team space.</p>
    </section>
  )
}

export default function DashboardPage() {
  const { currentWorkspace, loading: workspacesLoading, error: workspaceError, refreshWorkspaces } = useWorkspaces()
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [dataWorkspaceId, setDataWorkspaceId] = useState('')
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!currentWorkspace) {
      return
    }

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
        if (!active) return
        setError(requestError.response?.data?.message || 'Could not load your workspace overview.')
      })
      .finally(() => {
        if (active) setDataWorkspaceId(currentWorkspace._id)
      })

    return () => { active = false }
  }, [currentWorkspace, refreshKey])

  const loading = Boolean(currentWorkspace && dataWorkspaceId !== currentWorkspace._id)

  const summary = useMemo(() => {
    const now = new Date()
    const completed = tasks.filter((task) => task.status === 'completed').length
    const overdue = tasks.filter((task) => (
      task.dueDate && new Date(task.dueDate) < now && task.status !== 'completed'
    )).length
    return {
      completed,
      pending: tasks.length - completed,
      overdue,
      completion: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
    }
  }, [tasks])

  const statusData = useMemo(() => Object.keys(statusNames).map((status) => ({
    name: statusNames[status],
    value: tasks.filter((task) => task.status === status).length,
    color: statusColors[status],
  })), [tasks])

  const priorityData = useMemo(() => Object.keys(priorityColors).map((priority) => ({
    name: priority.charAt(0).toUpperCase() + priority.slice(1),
    value: tasks.filter((task) => task.priority === priority).length,
    color: priorityColors[priority],
  })), [tasks])

  const recentTasks = useMemo(
    () => [...tasks].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5),
    [tasks],
  )

  if (workspacesLoading) return <div className="page-loading"><span className="spinner" /> Loading workspace…</div>
  if (workspaceError) {
    return (
      <section className="empty-panel">
        <h2>Could not load workspaces</h2>
        <p>{workspaceError}</p>
        <button className="secondary-button" type="button" onClick={refreshWorkspaces}>Try again</button>
      </section>
    )
  }
  if (!currentWorkspace) return <EmptyWorkspace />

  return (
    <div className="dashboard-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">WORKSPACE OVERVIEW</div>
          <h1>Good work starts with a clear view.</h1>
          <p>Here’s what’s happening across {currentWorkspace.name}.</p>
        </div>
        <Link className="primary-button heading-action" to="/projects"><Plus size={16} /> New project</Link>
      </div>

      {error && (
        <div className="inline-error" role="alert">
          {error}
          <button type="button" className="text-button" onClick={() => { setDataWorkspaceId(''); setRefreshKey((key) => key + 1) }}>Retry</button>
        </div>
      )}

      <div className="stats-grid">
        <article className="stat-card">
          <div className="stat-card-top"><span>Total projects</span><span className="stat-icon blue"><BriefcaseBusiness size={17} /></span></div>
          <strong>{loading ? '—' : projects.length}</strong>
          <small>in this workspace</small>
        </article>
        <article className="stat-card">
          <div className="stat-card-top"><span>Total tasks</span><span className="stat-icon violet"><CircleDashed size={17} /></span></div>
          <strong>{loading ? '—' : tasks.length}</strong>
          <small>{summary.completion}% completed</small>
        </article>
        <article className="stat-card">
          <div className="stat-card-top"><span>Completed</span><span className="stat-icon green"><CheckCircle2 size={17} /></span></div>
          <strong>{loading ? '—' : summary.completed}</strong>
          <small>of {tasks.length} tasks</small>
        </article>
        <article className="stat-card">
          <div className="stat-card-top"><span>Overdue</span><span className="stat-icon amber"><Clock3 size={17} /></span></div>
          <strong>{loading ? '—' : summary.overdue}</strong>
          <small>tasks need attention</small>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="content-card chart-card">
          <div className="section-heading">
            <div><h2>Task status</h2><p>How work is moving</p></div>
            <Link to="/tasks">View tasks <ArrowUpRight size={14} /></Link>
          </div>
          {loading ? <div className="chart-placeholder">Loading tasks…</div> : tasks.length === 0 ? (
            <div className="chart-placeholder">Tasks will appear here as your team adds work.</div>
          ) : (
            <div className="chart-content">
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={78} paddingAngle={4} stroke="none">
                      {statusData.map((item) => <Cell key={item.name} fill={item.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="chart-center"><strong>{tasks.length}</strong><span>tasks</span></div>
              </div>
              <div className="chart-legend">
                {statusData.map((item) => (
                  <div key={item.name}><span><i style={{ background: item.color }} />{item.name}</span><strong>{item.value}</strong></div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="content-card chart-card">
          <div className="section-heading">
            <div><h2>Priority overview</h2><p>Keep focus on what matters</p></div>
            <span className="quiet-label">All tasks</span>
          </div>
          {loading ? <div className="chart-placeholder">Loading priorities…</div> : tasks.length === 0 ? (
            <div className="chart-placeholder">Priority distribution appears once tasks are added.</div>
          ) : (
            <div className="priority-list">
              {priorityData.map((item) => (
                <div className="priority-row" key={item.name}>
                  <div><span className="priority-dot" style={{ background: item.color }} />{item.name}</div>
                  <div className="priority-track"><span style={{ width: `${(item.value / tasks.length) * 100}%`, background: item.color }} /></div>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="content-card projects-preview">
          <div className="section-heading">
            <div><h2>Recent projects</h2><p>Your team’s latest focus areas</p></div>
            <Link to="/projects">All projects <ArrowUpRight size={14} /></Link>
          </div>
          {loading ? <div className="chart-placeholder">Loading projects…</div> : projects.length === 0 ? (
            <div className="compact-empty">No projects yet. Create one to start planning.</div>
          ) : projects.slice(0, 4).map((project) => (
            <Link to="/projects" className="project-preview-row" key={project._id}>
              <span className="project-avatar">{project.name.slice(0, 1).toUpperCase()}</span>
              <span className="project-preview-name"><strong>{project.name}</strong><small>{project.status.replace('-', ' ')}</small></span>
              <span className="priority-pill" data-priority={project.priority}>{project.priority}</span>
              <ArrowDownRight size={15} className="muted-icon" />
            </Link>
          ))}
        </section>

        <section className="content-card recent-activity">
          <div className="section-heading">
            <div><h2>Recently updated tasks</h2><p>Latest activity in this workspace</p></div>
          </div>
          {loading ? <div className="chart-placeholder">Loading activity…</div> : recentTasks.length === 0 ? (
            <div className="compact-empty">No task activity yet.</div>
          ) : recentTasks.map((task) => (
            <div className="activity-row" key={task._id}>
              <span className="activity-bullet" />
              <div><strong>{task.title}</strong><small>{task.project?.name || 'Project task'} · {statusNames[task.status]}</small></div>
              <time>{new Date(task.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
