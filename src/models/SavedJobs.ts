import { model, Schema } from "mongoose";

// ============================================================
// SAVED JOB SCHEMA
// ============================================================

const savedJobSchema = new Schema(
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
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate saved jobs

savedJobSchema.index(
  {
    user: 1,
    job: 1,
  },
  {
    unique: true,
  }
);

// Export model

export default model(
  "SavedJob",
  savedJobSchema
);