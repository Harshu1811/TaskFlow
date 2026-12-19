import { useState } from 'react'
import { X } from 'lucide-react'

const blankTask = {
  title: '',
  description: '',
  projectId: '',
  assignee: '',
  status: 'todo',
  priority: 'medium',
  dueDate: '',
}

export default function TaskDialog({ task, projects, onClose, onSave, saving, error, canManage = true, canChangeStatus = true }) {
  const [form, setForm] = useState(() => task ? {
    title: task.title || '',
    description: task.description || '',
    projectId: task.project?._id || task.project || '',
    assignee: task.assignee?._id || task.assignee || '',
    status: task.status || 'todo',
    priority: task.priority || 'medium',
    dueDate: task.dueDate?.slice(0, 10) || '',
  } : {
    ...blankTask,
    projectId: projects[0]?._id || '',
  })

  const selectedProject = projects.find(({ _id }) => _id === form.projectId)
  const setField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    onSave({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      assignee: form.assignee || null,
      dueDate: form.dueDate || null,
    })
  }

  return (
    <div className="modal-backdrop">
      <section className="project-modal task-dialog" role="dialog" aria-modal="true" aria-labelledby="task-dialog-title">
        <div className="modal-heading">
          <div><div className="eyebrow">{task ? 'TASK DETAILS' : 'NEW WORK'}</div><h2 id="task-dialog-title">{task ? 'Update task' : 'Create a task'}</h2></div>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </div>
        <form className="project-form" onSubmit={handleSubmit}>
          <label className="form-wide"><span>Task title</span><input name="title" value={form.title} onChange={setField} maxLength={150} placeholder="What needs to get done?" required autoFocus disabled={!canManage} /></label>
          <label className="form-wide"><span>Description</span><textarea name="description" value={form.description} onChange={setField} maxLength={2000} rows={3} placeholder="Add helpful details…" disabled={!canManage} /></label>
          <label className="form-wide"><span>Project</span>
            <select name="projectId" value={form.projectId} onChange={setField} required disabled={Boolean(task) || !canManage}>
              {projects.map((project) => <option value={project._id} key={project._id}>{project.name}</option>)}
            </select>
          </label>
          <label><span>Status</span><select name="status" value={form.status} onChange={setField} disabled={!canManage && !canChangeStatus}><option value="todo">To do</option><option value="in-progress">In progress</option><option value="review">Review</option><option value="completed">Completed</option></select></label>
          <label><span>Priority</span><select name="priority" value={form.priority} onChange={setField} disabled={!canManage}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
          <label className="form-wide"><span>Assignee</span><select name="assignee" value={form.assignee} onChange={setField} disabled={!canManage}><option value="">Unassigned</option>{(selectedProject?.members || []).map((member) => <option key={member._id} value={member._id}>{member.name} · {member.email}</option>)}</select></label>
          <label className="form-wide"><span>Due date</span><input type="date" name="dueDate" value={form.dueDate} onChange={setField} disabled={!canManage} /></label>
          {error && <p className="form-error form-wide" role="alert">{error}</p>}
          <div className="modal-actions form-wide">
            <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="primary-button" disabled={saving || projects.length === 0 || (!canManage && !canChangeStatus)}>{saving ? 'Saving…' : task ? 'Save changes' : 'Create task'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
