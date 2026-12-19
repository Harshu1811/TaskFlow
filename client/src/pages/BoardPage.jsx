import { useEffect, useMemo, useState } from 'react'
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { CalendarDays, CirclePlus, GripVertical } from 'lucide-react'
import { fetchProjects } from '../services/projects'
import { fetchTasks, saveTask, updateTask } from '../services/tasks'
import useWorkspaces from '../context/useWorkspaces'
import useAuth from '../context/useAuth'
import TaskDialog from '../components/TaskDialog'

const columns = [
  { id: 'todo', label: 'To do', color: '#aab4c7' },
  { id: 'in-progress', label: 'In progress', color: '#6685ee' },
  { id: 'review', label: 'Review', color: '#d8a348' },
  { id: 'completed', label: 'Completed', color: '#4eb68c' },
]

function BoardTask({ task, onEdit }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task._id })
  const style = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.4 : 1,
  }
  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'completed'

  return (
    <article
      ref={setNodeRef}
      style={style}
      className="board-task"
      onDoubleClick={() => onEdit(task)}
    >
      <div className="board-task-top">
        <span className="priority-pill" data-priority={task.priority}>{task.priority}</span>
        <button className="drag-handle" type="button" aria-label={`Drag ${task.title}`} {...listeners} {...attributes}><GripVertical size={16} /></button>
      </div>
      <button className="board-task-title" type="button" onClick={() => onEdit(task)}>{task.title}</button>
      {task.description && <p>{task.description}</p>}
      <div className="board-task-project">{task.project?.name || 'Project'}</div>
      <div className="board-task-footer">
        <span className={`board-due ${overdue ? 'overdue' : ''}`}>
          <CalendarDays size={13} />
          {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'No due date'}
        </span>
        <span className="board-assignee" title={task.assignee?.name || 'Unassigned'}>
          {task.assignee?.name?.[0]?.toUpperCase() || '—'}
        </span>
      </div>
    </article>
  )
}

function BoardColumn({ column, tasks, onEdit }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })

  return (
    <section ref={setNodeRef} className={`board-column ${isOver ? 'is-over' : ''}`}>
      <header className="board-column-heading">
        <span className="column-dot" style={{ background: column.color }} />
        <h2>{column.label}</h2>
        <span className="column-count">{tasks.length}</span>
      </header>
      <div className="board-column-content">
        {tasks.length ? tasks.map((task) => <BoardTask key={task._id} task={task} onEdit={onEdit} />) : (
          <div className="board-empty">Drop a task here</div>
        )}
      </div>
    </section>
  )
}

export default function BoardPage() {
  const { currentWorkspace } = useWorkspaces()
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeTask, setActiveTask] = useState(null)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  )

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
        if (active) setError(requestError.response?.data?.message || 'Could not load the board.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [currentWorkspace, refreshKey])

  const groupedTasks = useMemo(() => Object.fromEntries(
    columns.map((column) => [column.id, tasks.filter((task) => task.status === column.id)]),
  ), [tasks])

  const changeStatus = async (task, newStatus) => {
    if (task.status === newStatus) return
    setError('')
    setTasks((current) => current.map((item) => item._id === task._id ? { ...item, status: newStatus } : item))
    try {
      await updateTask(task._id, { status: newStatus })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not change task status.')
      setRefreshKey((key) => key + 1)
    }
  }

  const handleDragEnd = ({ active, over }) => {
    setActiveTask(null)
    if (!over) return
    const task = tasks.find(({ _id }) => _id === active.id)
    if (!task) return

    const targetColumn = columns.find(({ id }) => id === over.id)
    const targetTask = tasks.find(({ _id }) => _id === over.id)
    const destination = targetColumn?.id || targetTask?.status
    if (destination) changeStatus(task, destination)
  }

  const handleSaveTask = async (payload) => {
    setSaving(true)
    setFormError('')
    try {
      const taskId = editing?._id
      const requestPayload = { ...payload }
      if (taskId) delete requestPayload.projectId
      await saveTask(taskId, requestPayload)
      setEditing(null)
      setRefreshKey((key) => key + 1)
    } catch (requestError) {
      setFormError(requestError.response?.data?.message || 'Could not update this task.')
    } finally {
      setSaving(false)
    }
  }

  if (!currentWorkspace) return <section className="empty-panel"><h2>No active workspace</h2><p>Choose an assigned workspace to view its board.</p></section>

  return (
    <div className="board-page">
      <div className="page-heading">
        <div><div className="eyebrow">TEAM BOARD · {currentWorkspace.name.toUpperCase()}</div><h1>Kanban board</h1><p>Drag tasks across columns to update their status. Double-click to edit.</p></div>
        <button type="button" className="primary-button heading-action" onClick={() => { setEditing({}); setFormError('') }} disabled={!projects.length}><CirclePlus size={16} /> New task</button>
      </div>
      {error && <div className="inline-error" role="alert">{error}<button className="text-button" type="button" onClick={() => setRefreshKey((key) => key + 1)}>Retry</button></div>}
      {loading ? <div className="page-loading"><span className="spinner" /> Loading board…</div> : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={({ active }) => setActiveTask(tasks.find(({ _id }) => _id === active.id) || null)}
          onDragCancel={() => setActiveTask(null)}
          onDragEnd={handleDragEnd}
        >
          <div className="kanban-board">
            {columns.map((column) => (
              <BoardColumn key={column.id} column={column} tasks={groupedTasks[column.id]} onEdit={(task) => { setEditing(task); setFormError('') }} />
            ))}
          </div>
          <DragOverlay>
            {activeTask && <article className="board-task board-task-overlay"><strong>{activeTask.title}</strong></article>}
          </DragOverlay>
        </DndContext>
      )}
      {!loading && tasks.length === 0 && <div className="board-empty-all">No tasks yet. Create one to start using your board.</div>}
      {editing !== null && (
        <TaskDialog
          task={editing?._id ? editing : null}
          projects={projects}
          onClose={() => setEditing(null)}
          onSave={handleSaveTask}
          saving={saving}
          error={formError}
          canManage={editing?._id ? (
            String(editing.project?.owner?._id || editing.project?.owner) === String(user?.id)
            || (user?.role === 'admin' && String(editing.project?.workspace?.owner?._id || editing.project?.workspace?.owner) === String(user?.id))
          ) : true}
          canChangeStatus={editing?._id ? (
            String(editing.project?.owner?._id || editing.project?.owner) === String(user?.id)
            || String(editing.assignee?._id || editing.assignee) === String(user?.id)
          ) : true}
        />
      )}
    </div>
  )
}
