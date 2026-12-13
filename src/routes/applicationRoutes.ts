import { Router } from "express";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware";

import { UserRole } from "../models/User";

import {
  apply,
  myApplications,
  jobApplications,
  updateStatus,
} from "../controllers/applicationController";

const router = Router();

// Job seeker authorization

const seeker = authorize(
  UserRole.JOBSEEKER
);

// Admin authorization

const manager = authorize(
  UserRole.JOB_ADMIN,
  UserRole.SUPER_ADMIN
);

// Protect all application routes

router.use(protect);

// View my applications

router.get(
  "/me",
  seeker,
  myApplications
);

// View applications for a specific job

router.get(
  "/job/:jobId",
  manager,
  jobApplications
);

// Apply for a job

router.post(
  "/:jobId",
  seeker,
  apply
);

// Update application status

router.patch(
  "/:id/status",
  manager,
  updateStatus
);

export default router;