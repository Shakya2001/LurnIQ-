import express from "express";
import {
  submitFeedback,
  getFeedback,
  getFeedbackStats,
} from "../controllers/chatFeedback.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated.js";

const router = express.Router();

// Submit feedback for a chatbot message
router.route("/submit").post(isAuthenticated, submitFeedback);

// Get feedback data (for admin/analytics)
router.route("/").get(isAuthenticated, getFeedback);

// Get feedback statistics
router.route("/stats").get(isAuthenticated, getFeedbackStats);

export default router;
