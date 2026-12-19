import express from "express";
import {
  addTaskComment,
  createTask,
  deleteTask,
  getTaskActivity,
  getTaskById,
  getTaskComments,
  getTasks,
  updateTask
} from "../controllers/taskController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.route("/")
  .get(getTasks)
  .post(createTask);

router.route("/:id")
  .get(getTaskById)
  .put(updateTask)
  .delete(deleteTask);

router.route("/:id/comments")
  .get(getTaskComments)
  .post(addTaskComment);

router.get("/:id/activity", getTaskActivity);

export default router;
