import { ChatFeedback } from "../models/chatFeedback.model.js";

export const submitFeedback = async (req, res) => {
  try {
    const {
      userId,
      courseId,
      sessionId,
      messageId,
      messageText,
      feedbackType,
      userMessage,
      confidence,
      topics,
      responseType,
      isGraphicDesignRelated,
      additionalData,
    } = req.body;

    // Validate required fields
    if (
      !userId ||
      !courseId ||
      !sessionId ||
      !messageId ||
      !messageText ||
      !feedbackType ||
      !userMessage
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // Validate feedback type
    if (!["thumbs_up", "thumbs_down"].includes(feedbackType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid feedback type. Must be 'thumbs_up' or 'thumbs_down'",
      });
    }

    // Check if feedback already exists for this message
    const existingFeedback = await ChatFeedback.findOne({
      sessionId,
      messageId,
    });

    if (existingFeedback) {
      // Update existing feedback
      existingFeedback.feedbackType = feedbackType;
      existingFeedback.updatedAt = new Date();
      await existingFeedback.save();

      return res.status(200).json({
        success: true,
        message: "Feedback updated successfully",
        feedback: existingFeedback,
      });
    }

    // Create new feedback
    const feedback = await ChatFeedback.create({
      userId,
      courseId,
      sessionId,
      messageId,
      messageText,
      feedbackType,
      userMessage,
      confidence,
      topics,
      responseType,
      isGraphicDesignRelated,
      additionalData,
    });

    return res.status(201).json({
      success: true,
      message: "Feedback submitted successfully",
      feedback,
    });
  } catch (error) {
    console.error("Error submitting feedback:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit feedback",
    });
  }
};

export const getFeedback = async (req, res) => {
  try {
    const { courseId, userId, page = 1, limit = 10 } = req.query;

    const query = {};
    if (courseId) query.courseId = courseId;
    if (userId) query.userId = userId;

    const skip = (page - 1) * limit;

    const feedback = await ChatFeedback.find(query)
      .populate("userId", "name email")
      .populate("courseId", "courseTitle")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await ChatFeedback.countDocuments(query);

    return res.status(200).json({
      success: true,
      feedback,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching feedback:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch feedback",
    });
  }
};

export const getFeedbackStats = async (req, res) => {
  try {
    const { courseId, userId } = req.query;

    const query = {};
    if (courseId) query.courseId = courseId;
    if (userId) query.userId = userId;

    const stats = await ChatFeedback.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$feedbackType",
          count: { $sum: 1 },
        },
      },
    ]);

    const result = {
      thumbs_up: 0,
      thumbs_down: 0,
      total: 0,
    };

    stats.forEach((stat) => {
      result[stat._id] = stat.count;
      result.total += stat.count;
    });

    result.satisfaction_rate =
      result.total > 0 ? (result.thumbs_up / result.total) * 100 : 0;

    return res.status(200).json({
      success: true,
      stats: result,
    });
  } catch (error) {
    console.error("Error fetching feedback stats:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch feedback stats",
    });
  }
};
