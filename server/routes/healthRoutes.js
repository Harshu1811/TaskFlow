import express from "express";
import mongoose from "mongoose";

const router = express.Router();

router.get("/", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    message: databaseConnected
      ? "TaskFlow API is ready"
      : "Database connection is unavailable",
    database: databaseConnected ? "Connected" : "Disconnected",
    timestamp: new Date().toISOString()
  });
});

export default router;