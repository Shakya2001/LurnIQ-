import mongoose from "mongoose";

const chatFeedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    sessionId: {
      type: String,
      required: true,
    },
    messageId: {
      type: String,
      required: true,
    },
    messageText: {
      type: String,
      required: true,
    },
    feedbackType: {
      type: String,
      enum: ["thumbs_up", "thumbs_down"],
      required: true,
    },
    userMessage: {
      type: String,
      required: true,
    },
    confidence: {
      type: Number,
    },
    topics: [String],
    responseType: {
      type: String,
    },
    isGraphicDesignRelated: {
      type: Boolean,
    },
    additionalData: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

// Create compound index for efficient queries
chatFeedbackSchema.index({ userId: 1, courseId: 1, createdAt: -1 });
chatFeedbackSchema.index({ sessionId: 1, messageId: 1 }, { unique: true });

export const ChatFeedback = mongoose.model("ChatFeedback", chatFeedbackSchema);
