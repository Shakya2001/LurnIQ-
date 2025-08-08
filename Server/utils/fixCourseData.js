import mongoose from "mongoose";
import { Course } from "../models/course.model.js";
import dotenv from "dotenv";

dotenv.config();

const fixCourseData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    // Fix courses with empty courseLevel
    const result = await Course.updateMany(
      { courseLevel: "" },
      { $unset: { courseLevel: 1 } }
    );

    console.log(`Fixed ${result.modifiedCount} courses with empty courseLevel`);

    // Fix courses with empty coursePrice
    const result2 = await Course.updateMany(
      { coursePrice: "" },
      { $unset: { coursePrice: 1 } }
    );

    console.log(
      `Fixed ${result2.modifiedCount} courses with empty coursePrice`
    );

    process.exit(0);
  } catch (error) {
    console.error("Error fixing course data:", error);
    process.exit(1);
  }
};

fixCourseData();
