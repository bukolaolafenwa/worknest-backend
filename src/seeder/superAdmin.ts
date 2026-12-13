import dotenv from "dotenv";
import mongoose from "mongoose";

import User, { UserRole } from "../models/User";

dotenv.config();

const seedSuperAdmin = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error("MONGODB_URI not found");
    }

    await mongoose.connect(mongoUri);

    console.log("MongoDB Connected");

  const existingAdmin = await User.findOne({
  email: process.env.ADMIN_EMAIL,
  role: UserRole.SUPER_ADMIN,
  });

   console.log("Existing Admin:", existingAdmin);

    if (existingAdmin) {
      console.log("Super Admin already exists");
      process.exit(0);
    }

   const admin = await User.create({
  fullName: process.env.ADMIN_NAME,
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
  role: UserRole.SUPER_ADMIN,
  isVerified: true,
});

    console.log(
      `Super Admin created successfully: ${admin.email}`
    );

    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seedSuperAdmin();