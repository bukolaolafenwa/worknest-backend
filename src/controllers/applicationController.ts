import { Request, Response } from "express";
import Job from "../models/Job";
import Application, {
  statuses,
} from "../models/Application";
import { UserRole } from "../models/User";

// ============================================================
// APPLY FOR A JOB
// POST /api/applications/:jobId
// Access: Job Seeker
// ============================================================

export async function apply(
  req: Request,
  res: Response
) {
  const job = await Job.findById(
    req.params.jobId
  );

  if (!job) {
    return res.status(404).json({
      success: false,
      message: "Job not found",
    });
  }

  const answers: unknown =
    req.body?.answers;

  // Validate application answers

  if (
    !Array.isArray(answers) ||
    answers.length !==
      job.applicationQuestions.length ||
    !answers.every(
      (answer) =>
        typeof answer === "string" &&
        answer.trim() &&
        answer.length <= 3000
    )
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Provide one answer per job question, up to 3000 characters each",
    });
  }

  // Create application

  const application =
    await Application.create({
      user: req.user!.id,
      job: job._id,
      questions: job.applicationQuestions,
      answers: answers.map(
        (answer) => answer.trim()
      ),
    });

  return res.status(201).json({
    success: true,
    application,
  });
}

// ============================================================
// VIEW MY APPLICATIONS
// GET /api/applications/me
// Access: Job Seeker
// ============================================================

export async function myApplications(
  req: Request,
  res: Response
) {
  const applications =
    await Application.find({
      user: req.user!.id,
    })
      .populate(
        "job",
        "jobTitle companyName location"
      )
      .sort({
        createdAt: -1,
      });

  return res.status(200).json({
    success: true,
    applications,
  });
}

// ============================================================
// VIEW APPLICATIONS FOR A PARTICULAR JOB
// GET /api/applications/job/:jobId
// Access: Job Admin and Super Admin
// ============================================================

export async function jobApplications(
  req: Request,
  res: Response
) {
  const job = await Job.findById(
    req.params.jobId
  );

  if (!job) {
    return res.status(404).json({
      success: false,
      message: "Job not found",
    });
  }

  // Check job ownership

  if (
    req.user!.role !== UserRole.SUPER_ADMIN &&
    String(job.createdBy) !== req.user!.id
  ) {
    return res.status(403).json({
      success: false,
      message: "You do not manage this job",
    });
  }

  const applications =
    await Application.find({
      job: job._id,
    })
      .populate(
        "user",
        "fullName email"
      )
      .sort({
        createdAt: -1,
      });

  return res.status(200).json({
    success: true,
    applications,
  });
}

// ============================================================
// UPDATE APPLICATION STATUS
// PATCH /api/applications/:id/status
// Access: Job Admin and Super Admin
// ============================================================

export async function updateStatus(
  req: Request,
  res: Response
) {
  const status = req.body?.status;

  // Validate status

  if (!statuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid status",
      statuses,
    });
  }

  const application =
    await Application.findById(
      req.params.id
    );

  if (!application) {
    return res.status(404).json({
      success: false,
      message: "Application not found",
    });
  }

  const job = await Job.findById(
    application.job
  );

  if (!job) {
    return res.status(404).json({
      success: false,
      message: "Job not found",
    });
  }

  // Check job ownership

  if (
    req.user!.role !== UserRole.SUPER_ADMIN &&
    String(job.createdBy) !== req.user!.id
  ) {
    return res.status(403).json({
      success: false,
      message: "You do not manage this job",
    });
  }

  application.status = status;

  await application.save();

  return res.status(200).json({
    success: true,
    application,
  });
}