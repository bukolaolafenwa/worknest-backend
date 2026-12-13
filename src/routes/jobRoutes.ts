import express from "express";
import { protect } from "../middleware/authMiddleware";
import { createJob, getJobs, getJob, updateJob, deleteJob, searchJobs, filterJobs } from "../controllers/jobController";
import { authorize } from "../middleware/authMiddleware";
import { UserRole } from "../models/User";



const router = express.Router();

// ============================================================
// PUBLIC ROUTES
// ============================================================

// Get all jobs
// GET /api/jobs
router.get("/", getJobs);

// Search jobs
// GET /api/jobs/search?q=keyword
router.get("/search", searchJobs);

// filter jobs by type, level, status
// GET /api/jobs/filter?jobType=Full%20Time&jobLevel=Senior%20Level&status=Active
router.get("/filter", filterJobs);

// Get single job
// GET /api/jobs/:id

router.get("/:id", getJob);

// ============================================================
// PROTECTED ROUTES (Admins only)
// ============================================================

// Create a new job
// POST /api/jobs

router.post(
  "/",
  protect,
  authorize(
    UserRole.SUPER_ADMIN,
    UserRole.JOB_ADMIN
  ),
  createJob
);

export default router;

// Update Job Route
router.put("/:id", protect, authorize(
    UserRole.SUPER_ADMIN,
    UserRole.JOB_ADMIN
  ),
  updateJob
);

router.delete("/:id", protect, authorize(
    UserRole.SUPER_ADMIN,
    UserRole.JOB_ADMIN
  ),
  deleteJob
);
