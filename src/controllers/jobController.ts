import { Request, Response } from "express";
import Job, { JobStatus } from "../models/Job";
import { UploadedFile } from "express-fileupload";
import cloudinary from "../config/cloudinary";
import User, { UserRole } from "../models/User";


// ============================================================
// CREATE JOB
// POST /api/jobs
// Access: Super Admin, Job Admin
// ============================================================

export const createJob = async (
req: Request,
res: Response
): Promise<void> => {
try {
const {
jobTitle,
location,
jobType,
jobLevel,
salaryMin,
salaryMax,
companyName,
companyWebsite,
jobDescription,
responsibilities,
requirements,
benefits,
applicationQuestions,
} = req.body;


// ============================================================
// CHECK FOR DUPLICATE JOB TITLE
// ============================================================

const existingJob = await Job.findOne({
  jobTitle,
});

if (existingJob) {
  res.status(400).json({
    success: false,
    message: "Job title already exists",
  });
  return;
}

// ============================================================
// UPLOAD COMPANY LOGO TO CLOUDINARY
// ============================================================

let companyLogoUrl = "";

if (req.files && req.files.companyLogo) {
  const file = req.files.companyLogo as UploadedFile;

  const result = await new Promise<{
    secure_url: string;
  }>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: "worknest/company-logos",
        },
        (error, result) => {
          if (error || !result) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      )
      .end(file.data);
  });

  companyLogoUrl = result.secure_url;
}

// ============================================================
// PARSE JSON ARRAYS FROM FORMDATA
// ============================================================

const parsedResponsibilities =
  typeof responsibilities === "string"
    ? JSON.parse(responsibilities)
    : responsibilities;

const parsedRequirements =
  typeof requirements === "string"
    ? JSON.parse(requirements)
    : requirements;

const parsedBenefits =
  typeof benefits === "string"
    ? JSON.parse(benefits)
    : benefits;

const parsedApplicationQuestions =
  typeof applicationQuestions === "string"
    ? JSON.parse(applicationQuestions)
    : applicationQuestions;

// ============================================================
// CREATE JOB
// ============================================================

const job = await Job.create({
  jobTitle,
  location,
  jobType,
  jobLevel,
  salaryMin: Number(salaryMin),
  salaryMax: Number(salaryMax),
  companyName,
  companyWebsite,
  companyLogo: companyLogoUrl,
  jobDescription,
  responsibilities: parsedResponsibilities,
  requirements: parsedRequirements,
  benefits: parsedBenefits,
  applicationQuestions:
    parsedApplicationQuestions,
  createdBy: req.user?.id,
});

res.status(201).json({
  success: true,
  message: "Job created successfully",
  job,
});


} catch (error: any) {
console.error(
"Create Job Error:",
error
);


res.status(500).json({
  success: false,
  message: error.message,
});


}
};


// ============================================================
// GET ALL JOBS
// GET /api/jobs
// Public
// ============================================================

export const getJobs = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const jobs = await Job.find()
      .populate(
        "createdBy",
        "firstName lastName email"
      )
      .sort({
        createdAt: -1,
      });

    res.status(200).json({
      success: true,
      count: jobs.length,
      jobs,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ============================================================
// GET SINGLE JOB
// GET /api/jobs/:id
// Public
// ============================================================

export const getJob = async (
req: Request,
res: Response
): Promise<void> => {
try {
const job = await Job.findById(
req.params.id
).populate(
"createdBy",
"firstName lastName email"
);


if (!job) {
  res.status(404).json({
    success: false,
    message: "Job not found",
  });
  return;
}

res.status(200).json({
  success: true,
  job,
});


} catch (error: any) {
res.status(500).json({
success: false,
message: error.message,
});
}
};


// ============================================================
// UPDATE JOB
// PUT /api/jobs/:id
// Access: Super Admin, Job Admin (only for their own jobs)
// ============================================================ 

export const updateJob = async (
req: Request,
res: Response
): Promise<void> => {
try {
const job = await Job.findById(req.params.id);


if (!job) {
  res.status(404).json({
    success: false,
    message: "Job not found",
  });
  return;
}

// ============================================================
// OWNERSHIP CHECK
// ============================================================

if (
  job.createdBy.toString() !== req.user?.id &&
  req.user?.role !== UserRole.SUPER_ADMIN
) {
  res.status(403).json({
    success: false,
    message:
      "Not authorized to update this job",
  });
  return;
}

// ============================================================
// COMPANY LOGO UPDATE
// ============================================================

let companyLogoUrl = job.companyLogo;

if (req.files && req.files.companyLogo) {
  const file = req.files.companyLogo as UploadedFile;

  const result = await new Promise<{
    secure_url: string;
  }>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: "worknest/company-logos",
        },
        (error, result) => {
          if (error || !result) {
            reject(error);
          } else {
            resolve(result);
          }
        }
      )
      .end(file.data);
  });

  companyLogoUrl = result.secure_url;
}

// ============================================================
// BUILD UPDATE OBJECT
// ============================================================

const updateData: Record<
  string,
  unknown
> = {};

if (req.body.jobTitle)
  updateData.jobTitle =
    req.body.jobTitle;

if (req.body.location)
  updateData.location =
    req.body.location;

if (req.body.jobType)
  updateData.jobType =
    req.body.jobType;

if (req.body.jobLevel)
  updateData.jobLevel =
    req.body.jobLevel;

if (req.body.salaryMin)
  updateData.salaryMin = Number(
    req.body.salaryMin
  );

if (req.body.salaryMax)
  updateData.salaryMax = Number(
    req.body.salaryMax
  );

if (req.body.companyName)
  updateData.companyName =
    req.body.companyName;

if (req.body.companyWebsite)
  updateData.companyWebsite =
    req.body.companyWebsite;

if (req.body.jobDescription)
  updateData.jobDescription =
    req.body.jobDescription;

if (req.body.responsibilities) {
  updateData.responsibilities =
    typeof req.body
      .responsibilities ===
    "string"
      ? JSON.parse(
          req.body
            .responsibilities
        )
      : req.body
          .responsibilities;
}

if (req.body.requirements) {
  updateData.requirements =
    typeof req.body
      .requirements ===
    "string"
      ? JSON.parse(
          req.body.requirements
        )
      : req.body
          .requirements;
}

if (req.body.benefits) {
  updateData.benefits =
    typeof req.body.benefits ===
    "string"
      ? JSON.parse(
          req.body.benefits
        )
      : req.body.benefits;
}

if (
  req.body.applicationQuestions
) {
  updateData.applicationQuestions =
    typeof req.body
      .applicationQuestions ===
    "string"
      ? JSON.parse(
          req.body
            .applicationQuestions
        )
      : req.body
          .applicationQuestions;
}

updateData.companyLogo =
  companyLogoUrl;

// ============================================================
// UPDATE
// ============================================================

const updatedJob =
  await Job.findByIdAndUpdate(
    req.params.id,
    {
      $set: updateData,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

res.status(200).json({
  success: true,
  message:
    "Job updated successfully",
  job: updatedJob,
});


} catch (error: any) {
console.error(
"Update Job Error:",
error
);


res.status(500).json({
  success: false,
  message: error.message,
});

}
};

// ============================================================
// DELETE JOB
// DELETE /api/jobs/:id
// Access: Super Admin, Job Admin (only for their own jobs)
// ============================================================

export const deleteJob = async (
req: Request,
res: Response
): Promise<void> => {
try {
const job = await Job.findById(req.params.id);

if (!job) {
  res.status(404).json({
    success: false,
    message: "Job not found",
  });
  return;
}

// ============================================================
// OWNERSHIP CHECK
// ============================================================

if (
  job.createdBy.toString() !== req.user?.id &&
  req.user?.role !== UserRole.SUPER_ADMIN
) {
  res.status(403).json({
    success: false,
    message:
      "Not authorized to delete this job",
  });
  return;
}

await Job.findByIdAndDelete(req.params.id);

res.status(200).json({
  success: true,
  message: "Job deleted successfully",
});


} catch (error: any) {
console.error(
"Delete Job Error:",
error
);


res.status(500).json({
  success: false,
  message: error.message,
});


}
};


// ============================================================
// SEARCH JOBS
// GET /api/jobs/search?keyword=
// Public
// ============================================================    

export const searchJobs = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const keyword = req.query.keyword as string;

    if (!keyword) {
      res.status(400).json({
        success: false,
        message: "Please provide a search keyword",
      });
      return;
    }

    const jobs = await Job.find({
      $or: [
        {
          jobTitle: {
            $regex: keyword,
            $options: "i",
          },
        },
        {
          jobDescription: {
            $regex: keyword,
            $options: "i",
          },
        },
        {
          companyName: {
            $regex: keyword,
            $options: "i",
          },
        },
      ],
    })
      .populate(
        "createdBy",
        "firstName lastName email"
      )
      .sort({
        createdAt: -1,
      });

    res.status(200).json({
      success: true,
      count: jobs.length,
      jobs,
    });
  } catch (error: any) {
    console.error(
      "Search Jobs Error:",
      error
    );

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// ============================================================ 
// filterJobs   
// GET /api/jobs/filter?location=&jobType=&jobLevel=&minSalary=&maxSalary=  
// Public
// ============================================================

export const filterJobs = async (
req: Request,
res: Response
): Promise<void> => {
try {
const {
location,
jobType,
jobLevel,
salary,
minSalary,
maxSalary,
} = req.query;

const filters: any = {};

// ============================================================
// LOCATION
// ============================================================

if (location) {
  filters.location = {
    $regex: location,
    $options: "i",
  };
}

// ============================================================
// JOB TYPE
// ============================================================

if (jobType) {
  filters.jobType = jobType;
}

// ============================================================
// JOB LEVEL
// ============================================================

if (jobLevel) {
  filters.jobLevel = jobLevel;
}

// ============================================================
// SALARY EXPECTATION
// Example:
// salary=500000
// Finds jobs where:
// salaryMin <= 500000 <= salaryMax
// ============================================================

if (salary) {
  filters.salaryMin = {
    $lte: Number(salary),
  };

  filters.salaryMax = {
    $gte: Number(salary),
  };
}

// ============================================================
// SALARY RANGE
// Example:
// minSalary=300000&maxSalary=800000
// ============================================================

if (!salary && (minSalary || maxSalary)) {
  if (minSalary) {
    filters.salaryMax = {
      $gte: Number(minSalary),
    };
  }

  if (maxSalary) {
    filters.salaryMin = {
      $lte: Number(maxSalary),
    };
  }
}

const jobs = await Job.find(filters)
  .populate(
    "createdBy",
    "firstName lastName email"
  )
  .sort({
    createdAt: -1,
  });

res.status(200).json({
  success: true,
  count: jobs.length,
  jobs,
});

} catch (error: any) {
console.error(
"Filter Jobs Error:",
error
);


  res.status(500).json({
    success: false,
    message: error.message,
  });

}
};
