import express, {
  ErrorRequestHandler,
} from "express";

import dotenv from "dotenv";
import mongoose from "mongoose";
import fileUpload from "express-fileupload";
import cookieParser from "cookie-parser";

import connectDB from "./config/db";

// Import routes

import authRoutes from "./routes/authRoutes";

import jobRoutes from "./routes/jobRoutes";

import applicationRoutes from "./routes/applicationRoutes";

import savedJobRoutes from "./routes/savedJobRoutes";

// Load environment variables

dotenv.config();

// Initialise Express

const app = express();

// ============================================================
// MIDDLEWARE
// ============================================================

// Parse JSON requests

app.use(express.json());

// Parse cookies

app.use(cookieParser());

// Handle file uploads

app.use(
  fileUpload({
    useTempFiles: false,

    limits: {
      fileSize: 10 * 1024 * 1024,
    },

    abortOnLimit: true,
  })
);

// ============================================================
// TEST ROUTE
// ============================================================

app.get("/", (req, res) => {
  res.send(
    "Welcome to The Worknest API!"
  );
});

// ============================================================
// REGISTER ROUTES
// ============================================================

// Authentication

app.use(
  "/api/auth",
  authRoutes
);

// Jobs

app.use(
  "/api/jobs",
  jobRoutes
);

// Applications

app.use(
  "/api/applications",
  applicationRoutes
);

// Saved jobs

app.use(
  "/api/saved-jobs",
  savedJobRoutes
);

// ============================================================
// GLOBAL ERROR HANDLER
// ============================================================

const handleError: ErrorRequestHandler = (
  error,
  _req,
  res,
  next
) => {
  if (res.headersSent) {
    return next(error);
  }

  // Duplicate records

  if (error?.code === 11000) {
    res.status(409).json({
      success: false,
      message: "Record already exists",
    });

  } else if (
    error instanceof
      mongoose.Error.CastError ||
    error instanceof
      mongoose.Error.ValidationError ||
    error?.status === 400
  ) {
    res.status(400).json({
      success: false,
      message:
        "Invalid ID or request data",
    });

  } else {
    res.status(500).json({
      success: false,
      message:
        "Unable to complete request",
    });
  }
};

app.use(handleError);

// ============================================================
// START SERVER
// ============================================================

if (require.main === module) {
  const PORT =
    process.env.PORT || 3800;

  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(
        `Server running on port ${PORT}`
      );
    });
  });
}

export default app;