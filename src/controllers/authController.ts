import { Request, Response } from "express";
import User, { UserRole } from "../models/User";
import { generateJWT, generateRandomToken, hashToken } from "../utils/generateToken";
import { verificationEmailTemplate, welcomeEmailTemplate, passwordResetEmailTemplate } from "../utils/emailTemplate";
import { sendEmail } from "../config/email";
import validator from "validator";


// ============================================================ 
// HELPER FUNCTION 
// ============================================================ 
// Generates a JWT Token
const sendTokenResponse = (
  user: any,
  statusCode: number,
  res: Response
): void => {
  const token = generateJWT(
  user._id.toString(),
  user.role,
  user.sessionVersion
);

  // Stores the Token in a Cookie
  res.cookie("token", token, {
    httpOnly: true,
    secure:
      process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge:
      7 * 24 * 60 * 60 * 1000,
  });

  // Sends the Token and User Info/Data in the Response
  res.status(statusCode).json({
    success: true,
    message: "Login successful",
    token,
    user: {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
    },
  });
};

// ============================================================
// REGISTER USER
// POST /api/auth/register  
// ============================================================

export const register = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const {
      fullName,
      email,
      password,
    } = req.body;

    if (
      !fullName ||
      !email ||
      !password
    ) {
      res.status(400).json({
        success: false,
        message:
          "Please provide all required fields",
      });
      return;
    }

    const existingUser =
      await User.findOne({ email });

    if (existingUser) {
      res.status(400).json({
        success: false,
        message:
          "User already exists with this email",
      });
      return;
    }

    // Generate verification token
    const rawToken =
      generateRandomToken();

    const hashedToken =
      hashToken(rawToken);

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      password,
      role: UserRole.JOBSEEKER,

      isVerified: false,

      emailVerifyToken:
        hashedToken,

      emailVerifyExpire:
        new Date(
          Date.now() +
            Number(
              process.env
                .EMAIL_VERIFY_TOKEN_EXPIRE ||
                86400000
            )
        ),
    });

    // IMPORTANT: route parameter version
    const verifyUrl =
`${process.env.CLIENT_URL}/verify-email/${rawToken}`;

    const { subject, html } =
      verificationEmailTemplate(
        user.fullName,
        verifyUrl
      );

    await sendEmail({
      to: user.email,
      subject,
      html,
    });

    res.status(201).json({
      success: true,
      message:
        "Account created. Please verify your email.",
    });
  } catch (error: any) {
    console.error(
      "Register error:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        error.message,
    });
  }
};

// ============================================================
// VERIFY EMAIL
// GET /api/auth/verify-email/:token
// ============================================================

export const verifyEmail = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { token } = req.params;

    // Validate token
    if (!token || Array.isArray(token)) {
      res.status(400).json({
        success: false,
        message: "Invalid verification token",
      });
      return;
    }

    // Hash token from URL
    const hashedToken = hashToken(token);

    // Find matching user
    const user = await User.findOne({
      emailVerifyToken: hashedToken,
      emailVerifyExpire: {
        $gt: new Date(),
      },
    });

    if (!user) {
      res.status(400).json({
        success: false,
        message:
          "Invalid or expired verification link",
      });
      return;
    }

    // Mark user as verified
    user.isVerified = true;

    // Clear verification fields
    user.emailVerifyToken = undefined;
    user.emailVerifyExpire = undefined;

    await user.save();

    // Send welcome email
    try {
      const { subject, html } =
        welcomeEmailTemplate(
          user.fullName
        );

      await sendEmail({
        to: user.email,
        subject,
        html,
      });
    } catch (emailError) {
      console.error(
        "Welcome email failed:",
        emailError
      );
    }

    res.status(200).json({
      success: true,
      message:
        "Email verified successfully! You can now log in.",
    });
  } catch (error) {
    console.error(
      "Verify email error:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        "Server error during verification",
    });
  }
};


// ============================================================
// LOGIN USER
// POST /api/auth/login
// ============================================================

export const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message:
          "Please provide email and password",
      });
      return;
    }

    // Find user and include password field for verification
    const user = await User.findOne({
      email,
    }).select("+password");

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
      return;
    }

    console.log("User found:", user.email);

    // Check if email is verified before password check
    if (!user.isVerified) {
    res.status(401).json({
    success: false,
    message:
      "Please verify your email before logging in. Check your inbox for the verification link.",
    });
    return;
    }

    // Compare password
    const isMatch =
      await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
      return;
    }

    sendTokenResponse(user, 200, res);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// ============================================================
// LOGOUT USER
// POST /api/auth/logout
// ============================================================

export const logout = async (
  req: Request,
  res: Response
): Promise<void> => {

  // Invalidate existing authentication tokens

  await User.updateOne(
    {
      _id: req.user!.id,
    },
    {
      $inc: {
        sessionVersion: 1,
      },
    }
  );

  // Clear authentication cookie

  res.clearCookie("token");

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};


// ============================================================
// GET CURRENT USER
// GET /api/auth/me
// ============================================================

  export const getMe = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user?.id) {
      res.status(401).json({
        success: false,
        message: "Not authorized",
      });
      return;
    }

    const user = await User.findById(
      req.user.id
    ).select(
      "-password -emailVerifyToken -emailVerifyExpire"
    );

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        phoneNumber: user.phoneNumber,
        bio: user.bio,
        dateOfBirth: user.dateOfBirth,
        profilePicture: user.profilePicture,
        currentLocation: user.currentLocation,
        country: user.country,
        language: user.language,
        preferredCurrency:
          user.preferredCurrency,
        isVerified: user.isVerified,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// ============================================================
// CREATE JOB ADMIN
// ============================================================

export const createJobAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    // Only Super Admin can create Job Admins
    if (
      req.user?.role !== UserRole.SUPER_ADMIN
    ) {
      res.status(403).json({
        success: false,
        message:
          "Only Super Admins can create Job Admins",
      });
      return;
    }

    const {
      fullName,
      email,
      phoneNumber,
      password,
    } = req.body;

    // ============================================================
    // VALIDATIONS
    // ============================================================

    if (
      !fullName ||
      !email ||
      !phoneNumber ||
      !password
    ) {
      res.status(400).json({
        success: false,
        message:
          "All fields are required",
      });
      return;
    }

    // Full Name Validation
    if (fullName.trim().length < 2) {
      res.status(400).json({
        success: false,
        message:
          "Full name must be at least 2 characters",
      });
      return;
    }

    // Email Validation
    if (!validator.isEmail(email)) {
      res.status(400).json({
        success: false,
        message:
          "Please provide a valid email address",
      });
      return;
    }

    // Password Validation
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

    if (!passwordRegex.test(password)) {
      res.status(400).json({
        success: false,
        message:
          "Password must contain at least one uppercase letter, one lowercase letter and one number",
      });
      return;
    }

    // Phone Number Validation
    if (
      !/^[0-9+\-\s()]+$/.test(phoneNumber)
    ) {
      res.status(400).json({
        success: false,
        message:
          "Please provide a valid phone number",
      });
      return;
    }

    // ============================================================
    // CHECK IF USER EXISTS
    // ============================================================

    const existingUser =
      await User.findOne({
        email: email.toLowerCase(),
      });

    if (existingUser) {
      res.status(400).json({
        success: false,
        message:
          "User already exists with this email",
      });
      return;
    }

    // ============================================================
    // CREATE JOB ADMIN
    // ============================================================

    const jobAdmin =
      await User.create({
        fullName,
        email: email.toLowerCase(),
        phoneNumber,
        password,
        role: UserRole.JOB_ADMIN,

        // Auto-verify admins
        isVerified: true,
      });

    res.status(201).json({
      success: true,
      message:
        "Job Admin created successfully",
      jobAdmin: {
        id: jobAdmin._id,
        fullName: jobAdmin.fullName,
        email: jobAdmin.email,
        phoneNumber:
          jobAdmin.phoneNumber,
        role: jobAdmin.role,
      },
    });
  } catch (error: any) {
    console.error(
      "Create Job Admin error:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        "Server error while creating Job Admin",
    });
  }
};

