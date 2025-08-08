import { User } from "../models/user.model.js";
import bcrypt from "bcryptjs";

export const seedSuperAdmin = async () => {
  try {
    // Check if super admin already exists
    const existingAdmin = await User.findOne({
      email: "superadmin@admin.com",
      role: "admin",
    });

    if (existingAdmin) {
      console.log("Super admin already exists");
      return;
    }

    // Create super admin
    const hashedPassword = await bcrypt.hash("12345678", 10);

    const superAdmin = await User.create({
      name: "Super Admin",
      email: "superadmin@admin.com",
      password: hashedPassword,
      role: "admin",
      description: "System Administrator",
    });

    console.log("Super admin created successfully:", superAdmin.email);
  } catch (error) {
    console.error("Error creating super admin:", error);
  }
};
