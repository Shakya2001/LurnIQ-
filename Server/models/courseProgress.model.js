import mongoose from "mongoose";

const courseProgressSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    completedLectures: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Lecture",
      },
    ],
    currentLecture: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lecture",
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  { timestamps: true }
);

// Create unique index for student-course combination
courseProgressSchema.index({ student: 1, course: 1 }, { unique: true });

export const CourseProgress = mongoose.model(
  "CourseProgress",
  courseProgressSchema
);
