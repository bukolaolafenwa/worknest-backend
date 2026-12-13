import express from "express";
import dotenv from "dotenv";
import connectDB from "./config/db";
import fileUpload from "express-fileupload";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes";
import jobRoutes from "./routes/jobRoutes";

// Load environment variables first
dotenv.config();

const app = express();

// Connect to MongoDB
connectDB();

// Middleware - first is Parse JSON
app.use(express.json());
app.use(fileUpload());
// app.use("/api/jobs", jobRoutes);
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);





// CORS Middleware - allows requests from frontend
// app.use((req, res, next) => {
//   res.header("Access-Control-Allow-Origin", process.env.CLIENT_URL || "*");
//   res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE");
//   res.header(
//     "Access-Control-Allow-Headers",
//     "Origin, X-Requested-With, Content-Type, Accept, Authorization"
//   );
//   res.header("Access-Control-Allow-Credentials", "true");
//   next();
// });

// Routes
app.get("/", (req, res) => {
  res.send("Welcome to The Worknest API!");
});



// Handle file uploads — for property images
app.use(
  fileUpload({
    useTempFiles:false,
    limits: { fileSize: 10 * 1024 * 1024 },//10 mb per file
    abortOnLimit:true
  })
);


// Start the server
const PORT = process.env.PORT || 3800;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log(`Frontend URL: ${process.env.CLIENT_URL}`);
});


export default app;