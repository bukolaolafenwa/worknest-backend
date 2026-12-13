import jwt from "jsonwebtoken";
import crypto from "crypto";

// ============================================================
// GENERATE JWT
// ============================================================

export const generateJWT = (
  userId: string,
  role: string,
  sessionVersion = 0
): string => {
  const secret =
    process.env.JWT_SECRET;

  if (!secret) {
    throw new Error(
      "JWT_SECRET not defined"
    );
  }

  return jwt.sign(
    {
      id: userId,
      role,
      sessionVersion,
    },
    secret,
    {
      expiresIn:
        process.env.JWT_EXPIRE || "7d",
    } as jwt.SignOptions
  );
};

// ============================================================
// GENERATE RANDOM TOKEN
// ============================================================

export const generateRandomToken =
  (): string => {
    return crypto
      .randomBytes(32)
      .toString("hex");
  };

// ============================================================
// HASH TOKEN
// ============================================================

export const hashToken = (
  token: string
): string => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};