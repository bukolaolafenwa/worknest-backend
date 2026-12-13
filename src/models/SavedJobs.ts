// import mongoose, { Document, Schema } from "mongoose";
// import { IUser } from "./User";
// import { IJob } from "./Job";

// // ============================================================
// // SAVED JOB DOCUMENT INTERFACE
// // ============================================================

// export interface ISavedJob extends Document {
//   user: mongoose.Types.ObjectId | IUser;
//   job: mongoose.Types.ObjectId | IJob;

//   createdAt: Date;
//   updatedAt: Date;
// }

// // ============================================================
// // SAVED JOB SCHEMA
// // ============================================================

// const savedJobSchema = new Schema<ISavedJob>(
//   {
//     user: {
//       type: Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },

//     job: {
//       type: Schema.Types.ObjectId,
//       ref: "Job",
//       required: true,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// // ============================================================
// // INDEXES
// // ============================================================

// // Prevent a user from saving the same job more than once
// savedJobSchema.index(
//   {
//     user: 1,
//     job: 1,
//   },
//   {
//     unique: true,
//   }
// );

// // Speed up fetching a user's saved jobs
// savedJobSchema.index({
//   user: 1,
// });

// // ============================================================
// // MODEL
// // ============================================================

// const SavedJob = mongoose.model<ISavedJob>(
//   "SavedJob",
//   savedJobSchema
// );

// export default SavedJob;