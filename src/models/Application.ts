import { model, Schema } from "mongoose";

// Application statuses

export const statuses = [
  "pending",
  "reviewing",
  "shortlisted",
  "accepted",
  "rejected",
] as const;

// Application schema

const applicationSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    job: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    answers: {
      type: [String],
      required: true,
    },

    questions: {
      type: [String],
      required: true,
    },

    status: {
      type: String,
      enum: statuses,
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate applications

applicationSchema.index(
  {
    user: 1,
    job: 1,
  },
  {
    unique: true,
  }
);

// Improve application retrieval

applicationSchema.index({
  job: 1,
  createdAt: -1,
});

// Export model

export default model(
  "Application",
  applicationSchema
);