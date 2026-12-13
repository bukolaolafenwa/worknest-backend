import { Request, Response } from "express";
import Job from "../models/Job";
import SavedJob from "../models/SavedJobs";

// ============================================================
// SAVE A JOB
// POST /api/saved-jobs/:jobId
// ============================================================

export async function saveJob(
  req: Request,
  res: Response
) {
  // Check whether the job exists

  const job = await Job.findById(
    req.params.jobId
  ).select("_id");

  if (!job) {
    return res.status(404).json({
      success: false,
      message: "Job not found",
    });
  }

  // Save job

  const savedJob =
    await SavedJob.create({
      user: req.user!.id,
      job: job._id,
    });

  return res.status(201).json({
    success: true,
    savedJob,
  });
}

// ============================================================
// UNSAVE A JOB
// DELETE /api/saved-jobs/:jobId
// ============================================================

export async function unsaveJob(
  req: Request,
  res: Response
) {
  const result =
    await SavedJob.deleteOne({
      user: req.user!.id,
      job: String(req.params.jobId),
    });

  if (!result.deletedCount) {
    return res.status(404).json({
      success: false,
      message: "Saved job not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Job removed from saved jobs",
  });
}

// ============================================================
// GET ALL MY SAVED JOBS
// GET /api/saved-jobs
// ============================================================

export async function savedJobs(
  req: Request,
  res: Response
) {
  const saved =
    await SavedJob.find({
      user: req.user!.id,
    })
      .populate("job")
      .sort({
        createdAt: -1,
      });

  return res.status(200).json({
    success: true,
    jobs: saved
      .map((row) => row.job)
      .filter(Boolean),
  });
}