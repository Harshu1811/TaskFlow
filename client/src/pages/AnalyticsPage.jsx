import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fetchProjects } from '../services/projects'
import { fetchTasks } from '../services/tasks'
import useWorkspaces from '../context/useWorkspaces'

const priorities = [
  { key: 'low', name: 'Low', color: '#78bd9f' },
  { key: 'medium', name: 'Medium', color: '#6984e8' },
  { key: 'high', name: 'High', color: '#e5a545' },
  { key: 'urgent', name: 'Urgent', color: '#dc6873' },
]

export default function AnalyticsPage() {
  const { currentWorkspace } = useWorkspaces()
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!currentWorkspace) return undefined

    let active = true
    Promise.all([
      fetchTasks({ workspaceId: currentWorkspace._id }),
      fetchProjects({ workspaceId: currentWorkspace._id }),
    ])
      .then(([taskResults, projectResults]) => {
        if (!active) return
        setTasks(taskResults)
        setProjects(projectResults)
        setError('')
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load analytics.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [currentWorkspace, refreshKey])

  const summary = useMemo(() => {
    const now = new Date()
    const completed = tasks.filter((task) => task.status === 'completed').length
    return {
      completed,
      pending: tasks.length - completed,
      overdue: tasks.filter((task) => task.dueDate && new Date(task.dueDate) < now && task.status !== 'completed').length,
      rate: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
    }
  }, [tasks])

  const statusData = useMemo(() => [
    { name: 'To do', value: tasks.filter((task) => task.status === 'todo').length },
    { name: 'In progress', value: tasks.filter((task) => task.status === 'in-progress').length },
    { name: 'Review', value: tasks.filter((task) => task.status === 'review').length },
    { name: 'Completed', value: tasks.filter((task) => task.status === 'completed').length },
  ], [tasks])

  const priorityData = useMemo(() => priorities.map((priority) => ({
    name: priority.name,
    value: tasks.filter((task) => task.priority === priority.key).length,
    color: priority.color,
  })), [tasks])

  const projectData = useMemo(() => projects.map((project) => {
    const projectTasks = tasks.filter((task) => (task.project?._id || task.project) === project._id)
    const completed = projectTasks.filter((task) => task.status === 'completed').length
    return {
      name: project.name.length > 18 ? `${project.name.slice(0, 17)}…` : project.name,
      total: projectTasks.length,
      completed,
      progress: projectTasks.length ? Math.round((completed / projectTasks.length) * 100) : 0,
    }
  }), [projects, tasks])

  if (!currentWorkspace) return <section className="empty-panel"><h2>No active workspace</h2><p>Select a workspace to see its analytics.</p></section>

  return (
    <div className="analytics-page">
      <div className="page-heading"><div><div className="eyebrow">INSIGHTS · {currentWorkspace.name.toUpperCase()}</div><h1>Analytics</h1><p>A live snapshot of task and project progress.</p></div></div>
      {error && <div className="inline-error" role="alert">{error}<button className="text-button" type="button" onClick={() => { setLoading(true); setRefreshKey((key) => key + 1) }}>Retry</button></div>}

      <div className="stats-grid analytics-stats">
        <article className="stat-card"><div className="stat-card-top"><span>Total tasks</span><span className="quiet-label">Workspace</span></div><strong>{loading ? '—' : tasks.length}</strong><small>across {projects.length} projects</small></article>
        <article className="stat-card"><div className="stat-card-top"><span>Completed</span><span className="stat-icon green">✓</span></div><strong>{loading ? '—' : summary.completed}</strong><small>{summary.rate}% completion rate</small></article>
        <article className="stat-card"><div className="stat-card-top"><span>Pending</span><span className="stat-icon blue">↗</span></div><strong>{loading ? '—' : summary.pending}</strong><small>tasks in progress or to do</small></article>
        <article className="stat-card"><div className="stat-card-top"><span>Overdue</span><span className="stat-icon amber">!</span></div><strong>{loading ? '—' : summary.overdue}</strong><small>unfinished past due date</small></article>
      </div>

      <div className="analytics-grid">
        <section className="content-card analytics-chart-card"><div className="section-heading"><div><h2>Task completion</h2><p>Tasks grouped by current status</p></div></div>
          {loading ? <div className="chart-placeholder">Loading chart…</div> : tasks.length ? (
            <ResponsiveContainer width="100%" height={260}><BarChart data={statusData} margin={{ top: 8, right: 12, left: -20, bottom: 4 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="name" tick={{ fill: '#818ca0', fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fill: '#9aa3b3', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip cursor={{ fill: '#f6f8fc' }} /><Bar dataKey="value" name="Tasks" fill="#6685ee" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer>
          ) : <div className="chart-placeholder">Task charts will appear when the workspace has tasks.</div>}
        </section>

        <section className="content-card analytics-chart-card"><div className="section-heading"><div><h2>Priority distribution</h2><p>Task urgency across the team</p></div></div>
          {loading ? <div className="chart-placeholder">Loading chart…</div> : tasks.length ? (
            <div className="analytics-pie">
              <ResponsiveContainer width="100%" height={220}><PieChart><Pie data={priorityData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={83} paddingAngle={3} stroke="none">{priorityData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
              <div className="priority-legend">{priorityData.map((item) => <span key={item.name}><i style={{ background: item.color }} />{item.name}<strong>{item.value}</strong></span>)}</div>
            </div>
          ) : <div className="chart-placeholder">Priority distribution appears once tasks exist.</div>}
        </section>

        <section className="content-card analytics-projects"><div className="section-heading"><div><h2>Project progress</h2><p>Completed tasks per project</p></div></div>
          {loading ? <div className="chart-placeholder">Loading projects…</div> : projectData.length ? (
            <div className="project-progress-list">{projectData.map((project) => <div className="project-progress-row" key={project.name}><div><strong>{project.name}</strong><span>{project.completed} / {project.total} completed</span></div><div className="progress-track"><span style={{ width: `${project.progress}%` }} /></div><b>{project.progress}%</b></div>)}</div>
          ) : <div className="chart-placeholder">Create projects to track progress.</div>}
        </section>
      </div>
    </div>
  )
}
