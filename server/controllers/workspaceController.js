
import Workspace from "../models/Workspace.js";
import Project from "../models/Project.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import mongoose from "mongoose";

// Create workspace
export const createWorkspace = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Workspace name is required"
      });
    }

    const workspace = await Workspace.create({
      name: name.trim(),
      description,
      owner: req.user._id,
      members: [req.user._id]
    });

    res.status(201).json({
      success: true,
      message: "Workspace created successfully",
      workspace
    });
  } catch (error) {
    next(error);
  }
};

// Get user's workspaces
export const getWorkspaces = async (req, res, next) => {
  try {
    const workspaces = await Workspace.find({
      members: req.user._id
    })
    .populate("owner", "name email role")
    .populate("members", "name email role");

    res.status(200).json({
      success: true,
      count: workspaces.length,
      workspaces
    });
  } catch (error) {
    next(error);
  }
};

// Get single workspace
export const getWorkspaceById = async (req, res, next) => {
  try {
    const workspace = await Workspace.findOne({
      _id: req.params.id,
      members: req.user._id
    })
      .populate("owner", "name email role")
      .populate("members", "name email role");

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found or access denied"
      });
    }

    res.status(200).json({
      success: true,
      workspace
    });
  } catch (error) {
    next(error);
  }
};

const findWorkspaceOwnedByAdmin = async (workspaceId, user) => {
  if (!mongoose.isValidObjectId(workspaceId)) return null;

  return Workspace.findOne({
    _id: workspaceId,
    owner: user._id
  });
};

export const addWorkspaceMember = async (req, res, next) => {
  try {
    const workspace = await findWorkspaceOwnedByAdmin(req.params.id, req.user);
    if (!workspace) {
      return res.status(
        mongoose.isValidObjectId(req.params.id) ? 404 : 400
      ).json({ success: false, message: "Workspace not found" });
    }

    const body = req.body ?? {};
    let member;
    if (typeof body.email === "string" && body.email.trim()) {
      member = await User.findOne({
        email: body.email.trim().toLowerCase()
      }).select("_id name email");
    } else if (mongoose.isValidObjectId(body.memberId)) {
      member = await User.findById(body.memberId).select("_id name email");
    } else {
      return res.status(400).json({
        success: false,
        message: "Provide a valid member ID or email address"
      });
    }

    if (!member) {
      return res.status(404).json({ success: false, message: "Member not found" });
    }

    if (workspace.members.some((id) => String(id) === String(member._id))) {
      return res.status(409).json({ success: false, message: "User is already a workspace member" });
    }

    workspace.members.addToSet(member._id);
    await workspace.save();
    await Project.updateMany(
      { workspace: workspace._id },
      { $addToSet: { members: member._id } }
    );

    return res.status(201).json({
      success: true,
      message: "Workspace member added successfully",
      member
    });
  } catch (error) {
    return next(error);
  }
};

export const removeWorkspaceMember = async (req, res, next) => {
  try {
    const workspace = await findWorkspaceOwnedByAdmin(req.params.id, req.user);
    if (!workspace) {
      return res.status(
        mongoose.isValidObjectId(req.params.id) ? 404 : 400
      ).json({ success: false, message: "Workspace not found" });
    }

    const { memberId } = req.params;
    if (!mongoose.isValidObjectId(memberId)) {
      return res.status(400).json({ success: false, message: "Invalid member ID" });
    }

    if (String(workspace.owner) === String(memberId)) {
      return res.status(400).json({
        success: false,
        message: "The workspace owner cannot be removed"
      });
    }

    const isMember = workspace.members.some((id) => String(id) === String(memberId));
    if (!isMember) {
      return res.status(404).json({ success: false, message: "Workspace member not found" });
    }

    const projectIds = await Project.find({ workspace: workspace._id }).distinct("_id");
    workspace.members.pull(memberId);
    await workspace.save();
    await Project.updateMany(
      { workspace: workspace._id },
      { $pull: { members: memberId } }
    );
    await Task.updateMany(
      { project: { $in: projectIds }, assignee: memberId },
      { $set: { assignee: null } }
    );

    return res.status(200).json({
      success: true,
      message: "Workspace member removed successfully"
    });
  } catch (error) {
    return next(error);
  }
};
