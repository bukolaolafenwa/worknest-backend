import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import validator from "validator";

import User from "../models/User";

import { sendEmail } from "../config/email";

import {
  passwordResetEmailTemplate,
} from "../utils/emailTemplate";

import {
  generateRandomToken,
  hashToken,
} from "../utils/generateToken";

// ============================================================
// PASSWORD VALIDATION
// ============================================================

const resetMessage =
  "If the account exists, a password reset link will be sent.";

const badPassword =
  "Use at least 8 characters and at most 72 UTF-8 bytes.";

const validPassword = (
  password: unknown
): password is string =>
  typeof password === "string" &&
  password.trim().length >= 8 &&
  Buffer.byteLength(password) <= 72;

// ============================================================
// CLEAR PASSWORD RESET INFORMATION
// ============================================================

const clearReset = {
  $unset: {
    resetDigest: 1,
    resetExpires: 1,
    resetSentAt: 1,
  },
};

// ============================================================
// FORGOT PASSWORD
// POST /api/auth/forgot-password
// Access: Public
// ============================================================

export async function forgotPassword(
  req: Request,
  res: Response
) {
  const email = req.body?.email;

  if (
    typeof email !== "string" ||
    !validator.isEmail(email.trim())
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid email",
    });
  }

  const client = process.env.CLIENT_URL;

  if (!client) {
    return res.status(503).json({
      success: false,
      message: "Reset service unavailable",
    });
  }

  // Generate reset token

  const token = generateRandomToken();

  // Hash token before storing it

  const digest = hashToken(token);

  // Find verified user and save reset information

  const user =
    await User.findOneAndUpdate(
      {
        email: email.trim().toLowerCase(),

        isVerified: true,

        $or: [
          {
            resetSentAt: {
              $exists: false,
            },
          },
          {
            resetSentAt: {
              $lt: new Date(
                Date.now() - 60000
              ),
            },
          },
        ],
      },
      {
        $set: {
          resetDigest: digest,

          resetExpires: new Date(
            Date.now() + 3600000
          ),

          resetSentAt: new Date(),
        },
      }
    ).select("fullName email");

  // Return the same response for existing
  // and non-existing accounts

  res.status(200).json({
    success: true,
    message: resetMessage,
  });

  if (!user) return;

  // Create password reset link

  const url =
    client.replace(/\/$/, "") +
    "/reset-password/" +
    token;

  try {
    const template =
      passwordResetEmailTemplate(
        validator.escape(user.fullName),
        url
      );

    await sendEmail({
      to: user.email,
      ...template,
    });

  } catch {
    console.error(
      "Password reset email delivery failed"
    );

    await User.updateOne(
      {
        _id: user._id,
        resetDigest: digest,
      },
      clearReset
    );
  }
}

// ============================================================
// PASSWORD UPDATE HELPER FUNCTION
// ============================================================

async function replacePassword(
  filter: Record<string, unknown>,
  password: string
) {
  // updateOne does not run the existing
  // pre-save password hashing middleware

  const hash = await bcrypt.hash(
    password,
    10
  );

  return User.updateOne(
    filter,
    {
      ...clearReset,

      $set: {
        password: hash,
      },

      $inc: {
        sessionVersion: 1,
      },
    }
  );
}

// ============================================================
// RESET PASSWORD
// POST /api/auth/reset-password/:token
// Access: Public
// ============================================================

export async function resetPassword(
  req: Request,
  res: Response
) {
  const token = req.params.token;

  const password =
    req.body?.newPassword;

  if (!validPassword(password)) {
    return res.status(400).json({
      success: false,
      message: badPassword,
    });
  }

  const invalid = {
    success: false,
    message: "Invalid or expired reset link",
  };

  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return res.status(400).json(invalid);
  }

  // Find matching unexpired token

  const filter = {
    resetDigest: hashToken(token),

    resetExpires: {
      $gt: new Date(),
    },
  };

  if (!(await User.exists(filter))) {
    return res.status(400).json(invalid);
  }

  // Update password and consume reset token

  const result =
    await replacePassword(
      filter,
      password
    );

  if (!result.modifiedCount) {
    return res.status(400).json(invalid);
  }

  res.clearCookie("token");

  return res.status(200).json({
    success: true,
    message:
      "Password reset. Please log in again.",
  });
}

// ============================================================
// CHANGE PASSWORD
// PUT /api/auth/change-password
// Access: Authenticated User
// ============================================================

export async function changePassword(
  req: Request,
  res: Response
) {
  const {
    currentPassword,
    newPassword,
  } = req.body ?? {};

  if (!validPassword(newPassword)) {
    return res.status(400).json({
      success: false,
      message: badPassword,
    });
  }

  // Retrieve user and password

  const user = await User.findById(
    req.user!.id
  ).select("+password");

  if (
    !user ||
    typeof currentPassword !== "string" ||
    !(await user.comparePassword(
      currentPassword
    ))
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Current password is incorrect",
    });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({
      success: false,
      message:
        "Choose a different password",
    });
  }

  // Update password

  const result =
    await replacePassword(
      {
        _id: user._id,
        password: user.password,
      },
      newPassword
    );

  if (!result.modifiedCount) {
    return res.status(409).json({
      success: false,
      message: "Please log in again",
    });
  }

  res.clearCookie("token");

  return res.status(200).json({
    success: true,
    message:
      "Password changed. Please log in again.",
  });
}

// ============================================================
// UPDATE USER PROFILE
// PUT /api/auth/profile
// Access: Authenticated User
// ============================================================

export async function updateProfile(
  req: Request,
  res: Response
) {
  // Only these fields can be updated

  const fields = [
    "fullName",
    "phoneNumber",
    "country",
    "currentLocation",
    "bio",
    "dateOfBirth",
    "language",
    "preferredCurrency",
  ];

  const entries = Object.entries(
    req.body ?? {}
  );

  if (
    !entries.length ||
    entries.some(
      ([key, value]) =>
        !fields.includes(key) ||
        typeof value !== "string"
    )
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Provide supported profile fields",
      fields,
    });
  }

  const user =
    await User.findByIdAndUpdate(
      req.user!.id,
      {
        $set: Object.fromEntries(entries),
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    ).select(fields.join(" "));

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  return res.status(200).json({
    success: true,
    user,
  });
}