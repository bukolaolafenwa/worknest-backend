import {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt from "jsonwebtoken";

import User from "../models/User";

// ============================================================
// PROTECT MIDDLEWARE
// ============================================================

export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    // Retrieve Bearer token

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith(
        "Bearer "
      )
    ) {
      token =
        req.headers.authorization.split(
          " "
        )[1];
    }

    if (!token) {
      res.status(401).json({
        success: false,
        message:
          "Not authorized - no token provided",
      });

      return;
    }

    const secret =
      process.env.JWT_SECRET;

    if (!secret) {
      throw new Error(
        "JWT_SECRET is not configured"
      );
    }

    // Verify JWT

    const decoded = jwt.verify(
      token,
      secret
    ) as {
      id: string;
      role: string;
      sessionVersion?: number;
    };

    // Retrieve current user information

    const user = await User.findById(
      decoded.id
    ).select("role sessionVersion");

    // Reject tokens issued before
    // a password change or reset

    if (
      !user ||
      (decoded.sessionVersion ?? 0) !==
        user.sessionVersion
    ) {
      res.status(401).json({
        success: false,
        message: "Please log in again",
      });

      return;
    }

    // Attach user information

    req.user = {
      id: decoded.id,
      role: user.role,
    };

    next();

  } catch {
    res.status(401).json({
      success: false,
      message:
        "Not authorized - invalid or expired token",
    });
  }
};

// ============================================================
// ROLE-BASED AUTHORIZATION
// ============================================================

export const authorize =
  (...roles: string[]) =>
  (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Not authorized",
      });

      return;
    }

    if (
      !roles.includes(req.user.role)
    ) {
      res.status(403).json({
        success: false,
        message:
          "Access denied - insufficient permissions",
      });

      return;
    }

    next();
  };