
import mongoose from "mongoose";
import Project from "../models/Project.js";
import Workspace from "../models/Workspace.js";
import Task from "../models/Task.js";

const allowedStatuses = ["planning", "active", "completed", "on-hold"];
const allowedPriorities = ["low", "medium", "high", "urgent"];

const isValidDate = (value) => {
  return value === null || value === "" ||
    (!Number.isNaN(Date.parse(value)));
};

// Create project
export const createProject = async (req, res, next) => {
  try {
    const {
      name,
      description,
      workspaceId,
      status,
      priority,
      startDate,
      dueDate
    } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project name is required"
      });
    }

    if (!mongoose.isValidObjectId(workspaceId)) {
      return res.status(400).json({
        success: false,
        message: "Valid workspace ID is required"
      });
    }

    const workspace = await Workspace.findOne({
      _id: workspaceId,
      members: req.user._id
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found or access denied"
      });
    }

    if (String(workspace.owner) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Only the workspace owner can create projects"
      });
    }

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project status"
      });
    }

    if (priority && !allowedPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project priority"
      });
    }

    if (!isValidDate(startDate) || !isValidDate(dueDate)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project date"
      });
    }

    if (startDate && dueDate && new Date(dueDate) < new Date(startDate)) {
      return res.status(400).json({
        success: false,
        message: "Due date cannot be before start date"
      });
    }

    const project = await Project.create({
      name: name.trim(),
      description,
      workspace: workspace._id,
      owner: req.user._id,
      members: workspace.members,
      status,
      priority,
      startDate: startDate || null,
      dueDate: dueDate || null
    });

    const populatedProject = await Project.findById(project._id)
      .populate("owner", "name email")
      .populate("members", "name email")
      .populate("workspace", "name");

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      project: populatedProject
    });
  } catch (error) {
    next(error);
  }
};

// Get projects visible to current user
export const getProjects = async (req, res, next) => {
  try {
    const { workspaceId, status, priority } = req.query;

    const filter = {
      members: req.user._id
    };

    if (workspaceId) {
      if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid workspace ID"
        });
      }

      filter.workspace = workspaceId;
    }

    if (status) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project status"
        });
      }
      filter.status = status;
    }

    if (priority) {
      if (!allowedPriorities.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project priority"
        });
      }
      filter.priority = priority;
    }

    const projects = await Project.find(filter)
      .populate("owner", "name email")
      .populate("members", "name email")
      .populate("workspace", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      projects
    });
  } catch (error) {
    next(error);
  }
};

// Get one project
export const getProjectById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await Project.findOne({
      _id: req.params.id,
      members: req.user._id
    })
      .populate("owner", "name email")
      .populate("members", "name email")
      .populate("workspace", "name");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or access denied"
      });
    }

    res.status(200).json({
      success: true,
      project
    });
  } catch (error) {
    next(error);
  }
};

// Update project
export const updateProject = async (req, res, next) => {
  try {
    const { name, description, status, priority, startDate, dueDate } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await Project.findOne({
      _id: req.params.id,
      members: req.user._id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or access denied"
      });
    }

    if (String(project.owner) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Only the project owner can update this project"
      });
    }

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Project name cannot be empty"
        });
      }
      project.name = name.trim();
    }

    if (description !== undefined) project.description = description;

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project status"
        });
      }
      project.status = status;
    }

    if (priority !== undefined) {
      if (!allowedPriorities.includes(priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project priority"
        });
      }
      project.priority = priority;
    }

    if (startDate !== undefined) {
      if (!isValidDate(startDate)) {
        return res.status(400).json({
          success: false,
          message: "Invalid start date"
        });
      }
      project.startDate = startDate || null;
    }

    if (dueDate !== undefined) {
      if (!isValidDate(dueDate)) {
        return res.status(400).json({
          success: false,
          message: "Invalid due date"
        });
      }
      project.dueDate = dueDate || null;
    }

    if (
      project.startDate &&
      project.dueDate &&
      project.dueDate < project.startDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Due date cannot be before start date"
      });
    }

    await project.save();

    const updatedProject = await Project.findById(project._id)
      .populate("owner", "name email")
      .populate("members", "name email")
      .populate("workspace", "name");

    res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project: updatedProject
    });
  } catch (error) {
    next(error);
  }
};

// Delete project
export const deleteProject = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await Project.findOne({
      _id: req.params.id,
      members: req.user._id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found or access denied"
      });
    }

    if (String(project.owner) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Only the project owner can delete this project"
      });
    }

    await project.deleteOne();
    await Task.deleteMany({ project: project._id });

    res.status(200).json({
      success: true,
      message: "Project deleted successfully"
    });
  } catch (error) {
    next(error);
  }
};
