import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Task from "../models/Task.js";
import User from "../models/User.js";

test("public user schema defaults to member and hides password", async () => {
  const user = new User({
    name: "TaskFlow Member",
    email: "member@example.com",
    password: "long-enough-password"
  });

  assert.equal(user.role, "member");
  assert.equal(User.schema.path("password").options.select, false);
  await user.validate();
});

test("user schema rejects unsupported roles", async () => {
  const user = new User({
    name: "TaskFlow Member",
    email: "member@example.com",
    password: "long-enough-password",
    role: "superuser"
  });

  await assert.rejects(user.validate(), (error) => {
    assert.equal(error.errors.role.kind, "enum");
    return true;
  });
});

test("task schema accepts supported workflow states and priorities", async () => {
  const task = new Task({
    title: "Review project plan",
    project: new mongoose.Types.ObjectId(),
    createdBy: new mongoose.Types.ObjectId(),
    status: "review",
    priority: "urgent",
    comments: [{ body: "Ready for review", author: new mongoose.Types.ObjectId() }],
    activity: [{ action: "status_changed", actor: new mongoose.Types.ObjectId() }]
  });

  await task.validate();
});

test("task schema rejects unsupported status and priority values", async () => {
  const task = new Task({
    title: "Invalid task",
    project: new mongoose.Types.ObjectId(),
    createdBy: new mongoose.Types.ObjectId(),
    status: "blocked",
    priority: "critical"
  });

  await assert.rejects(task.validate(), (error) => {
    assert.equal(error.errors.status.kind, "enum");
    assert.equal(error.errors.priority.kind, "enum");
    return true;
  });
});

test("task schema requires a title and project owner", async () => {
  const task = new Task({ createdBy: new mongoose.Types.ObjectId() });

  await assert.rejects(task.validate(), (error) => {
    assert.equal(error.errors.title.kind, "required");
    assert.equal(error.errors.project.kind, "required");
    return true;
  });
});
