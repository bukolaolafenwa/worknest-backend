import mongoose, { Document, Schema } from "mongoose";
import bcrypt from "bcryptjs";

// ============================================================
// USER ROLE
// ============================================================

export enum UserRole {
  SUPER_ADMIN = "super_admin",
  JOB_ADMIN = "job_admin",
  JOBSEEKER = "jobseeker",
}

// ============================================================
// LANGUAGE
// ============================================================

export enum Language {
  ENGLISH = "English",
}

// ============================================================
// CURRENCY
// ============================================================

export enum Currency {
  USD = "American Dollar",
}

// ============================================================
// USER DOCUMENT INTERFACE
// ============================================================

export interface IUser extends Document {
  fullName: string
  email: string;
  password: string;
  phoneNumber?: string;
  currentLocation?: string;
  country?: string;
  dateOfBirth?: Date;
  bio?: string;
  profilePicture?: string;
  isVerified: boolean;
  sessionVersion: number;
  resetDigest?: string;
  resetExpires?: Date;
  resetSentAt?: Date;
  emailVerifyToken?: string;
  emailVerifyExpire?: Date;
  language: Language;
  preferredCurrency: Currency;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;

  comparePassword(
    enteredPassword: string
  ): Promise<boolean>;
}

// ============================================================
// USER SCHEMA
// ============================================================

const userSchema = new Schema<IUser>(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required"],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters"],
      maxlength: [100, "Full name cannot exceed 100 characters"],
    },

    email: {
      type: String,
      required: [true, "Email address is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },

    phoneNumber: {
      type: String,
      trim: true,
    },

    currentLocation: {
    type: String,
    trim: true,
    },

    country: {
    type: String,
    trim: true,
    },

    dateOfBirth: {
    type: Date,
    },

    bio: {
    type: String,
    trim: true,
    maxlength: [500, "Bio cannot exceed 500 characters"],
    },

    profilePicture: {
    type: String,
    },

    isVerified: {
    type: Boolean,
   default: false,
    },

    // Authentication session version

sessionVersion: {
  type: Number,
  default: 0,
},

// Hashed password reset token

resetDigest: {
  type: String,
  select: false,
  index: true,
  sparse: true,
},

// Password reset expiration

resetExpires: {
  type: Date,
  select: false,
},

// Last password reset email

resetSentAt: {
  type: Date,
  select: false,
},

    emailVerifyToken: {
    type: String,
    },

    emailVerifyExpire: {
    type: Date,
    },

    language: {
      type: String,
      enum: Object.values(Language),
      default: Language.ENGLISH,
    },

    preferredCurrency: {
      type: String,
      enum: Object.values(Currency),
      default: Currency.USD,
    },

    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.JOBSEEKER,
    },
  },
  {
    timestamps: true,
  }
);

// ============================================================
// HASH PASSWORD BEFORE SAVING
// ============================================================

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);

  this.password = await bcrypt.hash(
    this.password,
    salt
  );
});

// ============================================================
// COMPARE PASSWORD
// ============================================================

userSchema.methods.comparePassword =
  async function (
    enteredPassword: string
  ): Promise<boolean> {
    return await bcrypt.compare(
      enteredPassword,
      this.password
    );
  };

// ============================================================
// INDEXES
// ============================================================
userSchema.index({
  role: 1,
});

// ============================================================
// EXPORT
// ============================================================

export default mongoose.model<IUser>("User", userSchema);