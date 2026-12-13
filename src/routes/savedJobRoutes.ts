import { Router } from "express";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware";

import { UserRole } from "../models/User";

import {
  saveJob,
  unsaveJob,
  savedJobs,
} from "../controllers/savedJobController";

const router = Router();

// Protect all saved job routes

router.use(
  protect,
  authorize(UserRole.JOBSEEKER)
);

// Get saved jobs

router.get(
  "/",
  savedJobs
);

// Save a job

router.post(
  "/:jobId",
  saveJob
);

// Unsave a job

router.delete(
  "/:jobId",
  unsaveJob
);

export default router;