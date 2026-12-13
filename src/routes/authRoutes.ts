import express from "express";

import {
  register,
  login,
  logout,
  getMe,
  createJobAdmin,
  verifyEmail,
} from "../controllers/authController";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware";

const router = express.Router();

// ============================================================
// PUBLIC ROUTES
// ============================================================

// Register a new Job Seeker
// POST /api/auth/register

router.post("/register", register);

// Email verification
// GET /api/auth/verify-email/:token
router.get("/verify-email/:token", verifyEmail);

// Login
// POST /api/auth/login

router.post("/login", login);

// ============================================================
// PROTECTED ROUTES
// ============================================================

// Logout
// POST /api/auth/logout

router.post("/logout", protect, logout);

// Get current logged-in user
// GET /api/auth/me

router.get("/me", protect, getMe);

// ============================================================
// SUPER ADMIN ROUTES
// ============================================================

// Create Job Admin
// POST /api/auth/create-job-admin

router.post(
  "/create-job-admin",
  protect,
  authorize("super_admin"),
  createJobAdmin
);

export default router;