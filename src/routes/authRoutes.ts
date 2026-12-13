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
  forgotPassword,
  resetPassword,
  changePassword,
  updateProfile,
} from "../controllers/accountController";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware";

const router = express.Router();

// ============================================================
// PUBLIC ROUTES
// ============================================================

// Register job seeker

router.post(
  "/register",
  register
);

// Verify email

router.get(
  "/verify-email/:token",
  verifyEmail
);

// Login

router.post(
  "/login",
  login
);

// Forgot password

router.post(
  "/forgot-password",
  forgotPassword
);

// Reset password

router.post(
  "/reset-password/:token",
  resetPassword
);

// ============================================================
// PROTECTED ROUTES
// ============================================================

// Logout

router.post(
  "/logout",
  protect,
  logout
);

// Get current user

router.get(
  "/me",
  protect,
  getMe
);

// Update user profile

router.put(
  "/profile",
  protect,
  updateProfile
);

// Change password

router.put(
  "/change-password",
  protect,
  changePassword
);

// ============================================================
// SUPER ADMIN ROUTES
// ============================================================

// Create job admin

router.post(
  "/create-job-admin",
  protect,
  authorize("super_admin"),
  createJobAdmin
);

export default router;