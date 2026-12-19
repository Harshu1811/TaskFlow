
import express from "express";

import {
  createWorkspace,
  getWorkspaces,
  getWorkspaceById,
  addWorkspaceMember,
  removeWorkspaceMember
} from "../controllers/workspaceController.js";

import { protect, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.post("/", authorizeRoles("admin"), createWorkspace);
router.get("/", getWorkspaces);
router.get("/:id", getWorkspaceById);
router.post("/:id/members", authorizeRoles("admin"), addWorkspaceMember);
router.delete("/:id/members/:memberId", authorizeRoles("admin"), removeWorkspaceMember);

export default router;
