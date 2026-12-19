
import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

import connectDB from "./config/db.js";

import healthRoutes from "./routes/healthRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";

const app = express();
const isProduction = process.env.NODE_ENV === "production";

const getClientOrigin = () => {
  const origin = process.env.CLIENT_URL || (isProduction
    ? ""
    : "http://localhost:5173");

  if (!origin) {
    throw new Error("CLIENT_URL must be configured in production");
  }

  let parsedOrigin;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new Error("CLIENT_URL must be a valid origin");
  }

  if (
    !["http:", "https:"].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== origin
  ) {
    throw new Error("CLIENT_URL must contain only an HTTP or HTTPS origin");
  }

  return origin;
};

app.use(cors({ origin: getClientOrigin() }));
app.use(express.json({ limit: "10kb" }));

// API Routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

// Global error handler
app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "A record with these details already exists"
    });
  }

  if (err.name === "ValidationError" || err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body"
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large"
    });
  }

  console.error("Unhandled request error:", err.name || "Error");
  res.status(500).json({
    success: false,
    message: "Internal server error"
  });
});

// Start server
const startServer = async () => {
  try {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
      throw new Error(
        "MONGO_URI and JWT_SECRET must be configured"
      );
    }

    await connectDB();

    const port = Number(process.env.PORT || 5000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be an integer between 1 and 65535");
    }

    const server = await new Promise((resolve, reject) => {
      const listeningServer = app.listen(port);
      listeningServer.once("error", reject);
      listeningServer.once("listening", () => resolve(listeningServer));
    });

    console.log(`TaskFlow server running on port ${port}`);
    console.log(`API: http://localhost:${port}/api/health`);

    const shutdown = (signal) => {
      console.log(`${signal} received; shutting down TaskFlow server`);
      server.close(async (error) => {
        if (error) {
          console.error("HTTP server shutdown failed:", error.name);
          process.exitCode = 1;
        }

        try {
          await mongoose.disconnect();
        } catch (disconnectError) {
          console.error("MongoDB shutdown failed:", disconnectError.name);
          process.exitCode = 1;
        }
      });
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Server startup failed:", error.name || "Error");
    process.exit(1);
  }
};

startServer();
