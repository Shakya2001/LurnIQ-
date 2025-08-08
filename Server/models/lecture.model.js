import mongoose from "mongoose";

const lectureSchema = new mongoose.Schema(
  {
    lectureTitle: {
      type: String,
      required: true,
    },
    content: {
      type: String,
      default: "",
    },
    topImage: {
      url: { type: String },
      publicId: { type: String },
    },
    videoUrl: { type: String },
    publicId: { type: String },
    isPreviewFree: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Lecture = mongoose.model("Lecture", lectureSchema);
