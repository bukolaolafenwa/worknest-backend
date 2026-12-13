import mongoose, { Document, Schema } from "mongoose";

// ============================================================
// ENUMS
// ============================================================

export enum JobType {
  FULL_TIME = "Full Time",
  PERMANENT = "Permanent",
  CONTRACT = "Contract",
  PART_TIME = "Part Time",
  INTERNSHIP = "Internship",
  FREELANCE = "Freelance",
}

export enum JobLevel {
  ENTRY = "Entry Level",
  JUNIOR = "Junior Level",
  MID = "Mid Level",
  SENIOR = "Senior Level",
  LEAD = "Lead Level",
  MANAGER = "Manager Level",
}

export enum JobStatus {
  ACTIVE = "Active",
  CLOSED = "Closed",
  DRAFT = "Draft",
}

export enum ApplicationQuestions {
  WHY_INTERESTED = "Why are you interested in this role?",
  RELEVANT_PROJECT = "Describe a relevant project you've worked on.",
  AVAILABILITY = "What is your availability to start?",
}

// ============================================================
// INTERFACE
// ============================================================

export interface IJob extends Document {
  jobTitle: string;
  location: string;
  jobType: JobType;
  jobLevel: JobLevel;
  salaryMin: number;
  salaryMax: number;
  companyName: string;
  companyLogo?: string;
  companyWebsite: string;
  jobDescription: string;
  responsibilities: string[];
  requirements: string[];
  benefits?: string[];
  applicationQuestions: ApplicationQuestions[];
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// SCHEMA
// ============================================================

const jobSchema = new Schema<IJob>(
  {
    jobTitle: {
      type: String,
      required: [true, "Job title is required"],
      trim: true,
      minlength: [3, "Job title must be at least 3 characters"],
      maxlength: [100, "Job title cannot exceed 100 characters"],
    },

    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
    },

    jobType: {
      type: String,
      enum: Object.values(JobType),
      required: [true, "Job type is required"],
      trim: true,
    },

    jobLevel: {
      type: String,
      enum: Object.values(JobLevel),
      required: [true, "Job level is required"],
      trim: true,
    },

    salaryMin: {
    type: Number,
    required: [true, "Minimum salary is required"],
    min: [0, "Minimum salary cannot be negative"],
    },

    salaryMax: {
    type: Number,
    required: [true, "Maximum salary is required"],
    min: [0, "Maximum salary cannot be negative"],
    },

    companyName: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
    },

    companyWebsite: {
      type: String,
      trim: true,
    },

    companyLogo: {
      type: String,
      required: [true, "Company logo is required"],
    },

    jobDescription: {
      type: String,
      required: [true, "Job description is required"],
      trim: true,
      minlength: [50, "Description must be at least 50 characters"],
    },

    responsibilities: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],
      required: true,
      validate: {
        validator: (value: string[]) => value.length >= 3,
        message: "Please provide at least 3 responsibilities",
      },
    },

    requirements: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],
      required: true,
      validate: {
        validator: (value: string[]) => value.length >= 3,
        message: "Please provide at least 3 requirements",
      },
    },

     benefits: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],
      default: [],
    },


    applicationQuestions: {
      type: [
        {
          type: String,
          enum: Object.values(ApplicationQuestions),
        },
      ],
      required: true,
      validate: {
        validator: (value: string[]) => value.length === 3,
        message: "Please provide all 3 application questions",
      },
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// salary validation
jobSchema.pre("save", async function () {
  if (this.salaryMax < this.salaryMin) {
    throw new Error(
      "Maximum salary must be greater than or equal to minimum salary"
    );
  }
});

// ============================================================
// INDEXES
// ============================================================

// Full-text search
jobSchema.index({
  jobTitle: "text",
  jobDescription: "text",
  companyName: "text",
});

// Filtering
jobSchema.index({
  location: 1,
  jobType: 1,
});

// Salary filtering
jobSchema.index({
  salaryMin: 1,
  salaryMax: 1,
});

// Jobs by creator
jobSchema.index({
  createdBy: 1,
});

// Latest jobs
jobSchema.index({
  createdAt: -1,
});

// ============================================================
// EXPORT
// ============================================================

export default mongoose.model<IJob>("Job", jobSchema);

