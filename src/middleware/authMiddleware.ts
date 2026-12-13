import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// ============================================================
// PROTECT MIDDLEWARE
// Verifies JWT token and attaches user data to req.user
// ============================================================

export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    // Authorization Header:
    // Bearer eyJhbGciOiJIUzI1NiIs...

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Not authorized - no token provided",
      });
      return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const decoded = jwt.verify(token, secret) as {
      id: string;
      role: string;
    };

    // Attach user info to request

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Not authorized - invalid or expired token",
    });
  }
};

// ============================================================
// ROLE-BASED AUTHORIZATION MIDDLEWARE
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

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message:
          "Access denied - insufficient permissions",
      });
      return;
    }

    next();
  };
  