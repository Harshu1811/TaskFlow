import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

const createFirstAdmin = async () => {
  const { MONGO_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!MONGO_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error(
      "MONGO_URI, ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required"
    );
  }

  if (
    typeof ADMIN_NAME !== "string" ||
    ADMIN_NAME.trim().length < 2 ||
    ADMIN_NAME.trim().length > 50
  ) {
    throw new Error("ADMIN_NAME must be between 2 and 50 characters");
  }

  const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("ADMIN_EMAIL must be a valid email address");
  }

  if (ADMIN_PASSWORD.length < 12) {
    throw new Error("ADMIN_PASSWORD must contain at least 12 characters");
  }

  await mongoose.connect(MONGO_URI);
  const lockCollection = mongoose.connection.collection("admin_bootstrap_locks");
  let ownsLock = false;
  let adminCreated = false;

  try {
    try {
      await lockCollection.insertOne({
        _id: "initial-admin",
        createdAt: new Date()
      });
      ownsLock = true;
    } catch (error) {
      if (error.code === 11000) {
        throw new Error("Admin bootstrap has already run or is in progress");
      }
      throw error;
    }

    if (await User.exists({ role: "admin" })) {
      throw new Error("An administrator already exists; bootstrap is one-time");
    }

    if (await User.exists({ email: normalizedEmail })) {
      throw new Error("A user with ADMIN_EMAIL already exists");
    }

    await User.create({
      name: ADMIN_NAME.trim(),
      email: normalizedEmail,
      password: ADMIN_PASSWORD,
      role: "admin"
    });

    adminCreated = true;
    console.log("Initial administrator created successfully.");
  } finally {
    if (ownsLock && !adminCreated) {
      await lockCollection.deleteOne({ _id: "initial-admin" });
    }
  }
};

try {
  await createFirstAdmin();
} catch (error) {
  console.error("Admin bootstrap failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
