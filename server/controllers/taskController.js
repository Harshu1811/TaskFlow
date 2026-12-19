import mongoose from "mongoose";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import User from "../models/User.js";

const statuses = ["todo", "in-progress", "review", "completed"];
const priorities = ["low", "medium", "high", "urgent"];
const editableFields = new Set([
  "title",
  "description",
  "assignee",
  "status",
  "priority",
  "dueDate"
]);

const isValidDate = (value) => (
  value === null ||
  value === "" ||
  (typeof value === "string" && !Number.isNaN(Date.parse(value)))
);

const isProjectManager = (project, user) => (
  String(project.owner) === String(user._id) ||
  (
    user.role === "admin" &&
    String(project.workspace.owner) === String(user._id)
  )
);

const loadAccessibleProject = async (projectId, userId) => {
  if (!mongoose.isValidObjectId(projectId)) return null;

  return Project.findOne({
    _id: projectId,
    members: userId
  }).populate("workspace", "owner");
};

const loadAccessibleTask = async (taskId, userId) => {
  if (!mongoose.isValidObjectId(taskId)) return null;

  const task = await Task.findById(taskId)
    .populate("project", "owner workspace members");

  if (
    !task ||
    !task.project ||
    !task.project.members.some((memberId) => String(memberId) === String(userId))
  ) {
    return null;
  }

  const project = await Project.populate(task.project, {
    path: "workspace",
    select: "owner"
  });

  return { task, project };
};

const validateAssignee = async (assigneeId, project) => {
  if (assigneeId === null || assigneeId === "") return null;
  if (!mongoose.isValidObjectId(assigneeId)) return undefined;

  const isProjectMember = project.members.some(
    (memberId) => String(memberId) === String(assigneeId)
  );
  if (!isProjectMember) return undefined;

  return (await User.findById(assigneeId).select("_id")) || undefined;
};

export const getTasks = async (req, res, next) => {
  try {
    const { projectId, workspaceId, status, priority, assignee } = req.query;
    const projectFilter = { members: req.user._id };
    if (workspaceId) {
      if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ success: false, message: "Invalid workspace ID" });
      }
      projectFilter.workspace = workspaceId;
    }

    const accessibleProjects = await Project.find(projectFilter).select("_id");
    const filter = {
      project: { $in: accessibleProjects.map(({ _id }) => _id) }
    };

    if (projectId) {
      if (!mongoose.isValidObjectId(projectId)) {
        return res.status(400).json({ success: false, message: "Invalid project ID" });
      }
      if (!accessibleProjects.some(({ _id }) => String(_id) === String(projectId))) {
        return res.status(404).json({
          success: false,
          message: "Project not found or access denied"
        });
      }
      filter.project = projectId;
    }

    if (status) {
      if (!statuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid task status" });
      }
      filter.status = status;
    }

    if (priority) {
      if (!priorities.includes(priority)) {
        return res.status(400).json({ success: false, message: "Invalid task priority" });
      }
      filter.priority = priority;
    }

    if (assignee) {
      if (!mongoose.isValidObjectId(assignee)) {
        return res.status(400).json({ success: false, message: "Invalid assignee ID" });
      }
      filter.assignee = assignee;
    }

    const tasks = await Task.find(filter)
      .populate("assignee", "name email avatar")
      .populate("createdBy", "name email")
      .populate({
        path: "project",
        select: "name owner workspace members",
        populate: { path: "workspace", select: "owner" }
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    return next(error);
  }
};

export const createTask = async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const {
      title,
      description,
      projectId,
      assignee,
      status,
      priority,
      dueDate
    } = body;

    const project = await loadAccessibleProject(projectId, req.user._id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or access denied"
      });
    }

    if (!isProjectManager(project, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only a project manager can create tasks"
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ success: false, message: "Task title is required" });
    }

    if (status && !statuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid task status" });
    }

    if (priority && !priorities.includes(priority)) {
      return res.status(400).json({ success: false, message: "Invalid task priority" });
    }

    if (dueDate !== undefined && !isValidDate(dueDate)) {
      return res.status(400).json({ success: false, message: "Invalid due date" });
    }

    let taskAssignee = null;
    if (assignee !== undefined) {
      taskAssignee = await validateAssignee(assignee, project);
      if (taskAssignee === undefined) {
        return res.status(400).json({
          success: false,
          message: "Assignee must be a project member"
        });
      }
    }

    const task = await Task.create({
      title: title.trim(),
      description,
      project: project._id,
      createdBy: req.user._id,
      assignee: taskAssignee,
      status,
      priority,
      dueDate: dueDate || null,
      activity: [{ action: "created", actor: req.user._id }]
    });

    await task.populate([
      { path: "assignee", select: "name email avatar" },
      { path: "createdBy", select: "name email" }
    ]);

    return res.status(201).json({ success: true, task });
  } catch (error) {
    return next(error);
  }
};

export const getTaskById = async (req, res, next) => {
  try {
    const result = await loadAccessibleTask(req.params.id, req.user._id);
    if (!result) {
      return res.status(
        mongoose.isValidObjectId(req.params.id) ? 404 : 400
      ).json({
        success: false,
        message: "Task not found or access denied"
      });
    }

    await result.task.populate([
      { path: "assignee", select: "name email avatar" },
      { path: "createdBy", select: "name email" },
      { path: "comments.author", select: "name email avatar" }
    ]);

    return res.status(200).json({ success: true, task: result.task });
  } catch (error) {
    return next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const result = await loadAccessibleTask(req.params.id, req.user._id);
    if (!result) {
      return res.status(
        mongoose.isValidObjectId(req.params.id) ? 404 : 400
      ).json({ success: false, message: "Task not found or access denied" });
    }

    const { task, project } = result;
    const keys = Object.keys(body);
    if (keys.some((key) => !editableFields.has(key))) {
      return res.status(400).json({ success: false, message: "Unsupported task field" });
    }

    const manager = isProjectManager(project, req.user);
    const assignedUser = String(task.assignee) === String(req.user._id);
    if (!manager && (!assignedUser || keys.some((key) => key !== "status"))) {
      return res.status(403).json({
        success: false,
        message: "Only the project manager may edit these task fields"
      });
    }

    if (body.title !== undefined) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        return res.status(400).json({ success: false, message: "Task title cannot be empty" });
      }
      task.title = body.title.trim();
    }

    if (body.description !== undefined) task.description = body.description;

    if (body.status !== undefined) {
      if (!statuses.includes(body.status)) {
        return res.status(400).json({ success: false, message: "Invalid task status" });
      }
      task.status = body.status;
    }

    if (body.priority !== undefined) {
      if (!priorities.includes(body.priority)) {
        return res.status(400).json({ success: false, message: "Invalid task priority" });
      }
      task.priority = body.priority;
    }

    if (body.assignee !== undefined) {
      const assignee = await validateAssignee(body.assignee, project);
      if (assignee === undefined) {
        return res.status(400).json({
          success: false,
          message: "Assignee must be a project member"
        });
      }
      task.assignee = assignee;
    }

    if (body.dueDate !== undefined) {
      if (!isValidDate(body.dueDate)) {
        return res.status(400).json({ success: false, message: "Invalid due date" });
      }
      task.dueDate = body.dueDate || null;
    }

    const action = keys.length === 1 && keys[0] === "status"
      ? "status_changed"
      : "updated";
    task.activity.push({ action, actor: req.user._id });
    await task.save();
    await task.populate([
      { path: "assignee", select: "name email avatar" },
      { path: "createdBy", select: "name email" }
    ]);

    return res.status(200).json({ success: true, task });
  } catch (error) {
    return next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const result = await loadAccessibleTask(req.params.id, req.user._id);
    if (!result) {
      return res.status(
        mongoose.isValidObjectId(req.params.id) ? 404 : 400
      ).json({ success: false, message: "Task not found or access denied" });
    }

    if (!isProjectManager(result.project, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only a project manager can delete tasks"
      });
    }

    await result.task.deleteOne();
    return res.status(200).json({ success: true, message: "Task deleted successfully" });
  } catch (error) {
    return next(error);
  }
};

export const getTaskComments = async (req, res, next) => {
  try {
    const result = await loadAccessibleTask(req.params.id, req.user._id);
    if (!result) {
      return res.status(
        mongoose.isValidObjectId(req.params.id) ? 404 : 400
      ).json({ success: false, message: "Task not found or access denied" });
    }

    await result.task.populate("comments.author", "name email avatar");
    return res.status(200).json({
      success: true,
      count: result.task.comments.length,
      comments: result.task.comments
    });
  } catch (error) {
    return next(error);
  }
};

export const addTaskComment = async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const result = await loadAccessibleTask(req.params.id, req.user._id);
    if (!result) {
      return res.status(
        mongoose.isValidObjectId(req.params.id) ? 404 : 400
      ).json({ success: false, message: "Task not found or access denied" });
    }

    if (typeof body.body !== "string" || !body.body.trim()) {
      return res.status(400).json({ success: false, message: "Comment text is required" });
    }

    result.task.comments.push({
      body: body.body.trim(),
      author: req.user._id
    });
    result.task.activity.push({
      action: "comment_added",
      actor: req.user._id
    });
    await result.task.save();
    await result.task.populate("comments.author", "name email avatar");

    return res.status(201).json({
      success: true,
      comment: result.task.comments[result.task.comments.length - 1]
    });
  } catch (error) {
    return next(error);
  }
};

export const getTaskActivity = async (req, res, next) => {
  try {
    const result = await loadAccessibleTask(req.params.id, req.user._id);
    if (!result) {
      return res.status(
        mongoose.isValidObjectId(req.params.id) ? 404 : 400
      ).json({ success: false, message: "Task not found or access denied" });
    }

    await result.task.populate("activity.actor", "name email avatar");
    return res.status(200).json({
      success: true,
      count: result.task.activity.length,
      activity: result.task.activity
    });
  } catch (error) {
    return next(error);
  }
};
