import { Course } from "../models/course.model.js";
import { Lecture } from "../models/lecture.model.js";
import { CourseProgress } from "../models/courseProgress.model.js";
import cloudinary from "../utils/cloudinary.js";
import getDataUri from "../utils/dataUri.js";

export const createCourse = async (req, res) => {
  try {
    const {
      courseTitle,
      category,
      subTitle,
      description,
      courseLevel,
      coursePrice,
      topics,
      whatYouWillLearn,
      requirements,
      whoThisCourseIsFor,
    } = req.body;
    if (!courseTitle || !category) {
      return res.status(400).json({
        messge: "Course title and category is required",
        success: false,
      });
    }

    const courseData = {
      courseTitle,
      category,
      creator: req.id,
    };

    // Add optional fields if provided
    if (subTitle) courseData.subTitle = subTitle;
    if (description) courseData.description = description;
    if (courseLevel) courseData.courseLevel = courseLevel;
    if (coursePrice) courseData.coursePrice = coursePrice;
    if (topics) courseData.topics = topics;
    if (whatYouWillLearn) courseData.whatYouWillLearn = whatYouWillLearn;
    if (requirements) courseData.requirements = requirements;
    if (whoThisCourseIsFor) courseData.whoThisCourseIsFor = whoThisCourseIsFor;

    const course = await Course.create(courseData);

    return res.status(201).json({
      success: true,
      course,
      message: "Course created successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to create course",
      success: false,
    });
  }
};

export const getPublishedCourse = async (_, res) => {
  try {
    const courses = await Course.find({ isPublished: true }).populate({
      path: "creator",
      select: "name photoUrl description",
    });
    if (!courses) {
      return res.status(404).json({
        message: "Course not found",
      });
    }
    return res.status(200).json({
      success: true,
      courses,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to get course",
      success: false,
    });
  }
};

export const getCreatorCourses = async (req, res) => {
  try {
    const userId = req.id;
    const courses = await Course.find({ creator: userId }).populate("lectures");
    if (!courses) {
      return res.status(404).json({
        message: "Course not found",
        courses: [],
        success: false,
      });
    }
    return res.status(200).json({
      success: true,
      courses,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to get course",
      success: false,
    });
  }
};

export const editCourse = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const {
      courseTitle,
      subTitle,
      description,
      category,
      courseLevel,
      coursePrice,
      topics,
      whatYouWillLearn,
      requirements,
      whoThisCourseIsFor,
    } = req.body;
    const file = req.file;

    let course = await Course.findById(courseId).populate("lectures");
    if (!course) {
      return res.status(404).json({
        message: "Course not found!",
      });
    }
    let courseThumbnail;
    if (file) {
      try {
        const fileUri = getDataUri(file);
        courseThumbnail = await cloudinary.uploader.upload(fileUri, {
          folder: "course_thumbnails",
          quality: "auto",
          fetch_format: "auto",
        });
      } catch (uploadError) {
        console.log("Error uploading to Cloudinary:", uploadError);
        return res.status(500).json({
          message: "Failed to upload course thumbnail",
          success: false,
          error: uploadError.message,
        });
      }
    }

    const updateData = {
      courseTitle,
      subTitle,
      description,
      category,
      courseThumbnail: courseThumbnail?.secure_url,
    };

    // Only include courseLevel if it's a valid enum value
    if (
      courseLevel &&
      ["Beginner", "Medium", "Advance"].includes(courseLevel)
    ) {
      updateData.courseLevel = courseLevel;
    }

    // Only include coursePrice if it's a valid number
    if (
      coursePrice !== undefined &&
      coursePrice !== null &&
      coursePrice !== "" &&
      !isNaN(coursePrice)
    ) {
      updateData.coursePrice = Number(coursePrice);
    }

    // Handle topics if provided
    if (topics) {
      try {
        // Parse topics if it's a string (from FormData)
        if (typeof topics === "string") {
          updateData.topics = JSON.parse(topics);
        } else {
          updateData.topics = topics;
        }
      } catch (topicsError) {
        console.log("Error parsing topics:", topicsError);
        // If topics parsing fails, continue without topics
      }
    }

    // Handle whatYouWillLearn if provided
    if (whatYouWillLearn) {
      try {
        // Parse whatYouWillLearn if it's a string (from FormData)
        if (typeof whatYouWillLearn === "string") {
          updateData.whatYouWillLearn = JSON.parse(whatYouWillLearn);
        } else {
          updateData.whatYouWillLearn = whatYouWillLearn;
        }
      } catch (parseError) {
        console.log("Error parsing whatYouWillLearn:", parseError);
        // If parsing fails, continue without whatYouWillLearn
      }
    }

    // Handle requirements if provided
    if (requirements) {
      updateData.requirements = requirements;
    }

    // Handle whoThisCourseIsFor if provided
    if (whoThisCourseIsFor) {
      updateData.whoThisCourseIsFor = whoThisCourseIsFor;
    }

    course = await Course.findByIdAndUpdate(courseId, updateData, {
      new: true,
      runValidators: false, // Skip validation to avoid enum issues
    });

    return res.status(200).json({
      success: true,
      course,
      message: "Course updated successfully",
    });
  } catch (error) {
    console.log("Error updating course:", error);
    return res.status(500).json({
      message: "Failed to update course",
      success: false,
      error: error.message,
    });
  }
};

export const getCourseById = async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }
    return res.status(200).json({
      success: true,
      course,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to get course",
      success: false,
    });
  }
};

//lecture controllers

export const createLecture = async (req, res) => {
  try {
    const { lectureTitle } = req.body;
    const { courseId } = req.params;

    if (!lectureTitle || !courseId) {
      return res.status(400).json({
        message: "Lecture title is required",
        success: false,
      });
    }

    // Create the lecture first
    const lecture = await Lecture.create({ lectureTitle });

    // Update the course by adding the lecture ID to the lectures array
    // Using findByIdAndUpdate to avoid validation issues
    const course = await Course.findByIdAndUpdate(
      courseId,
      { $push: { lectures: lecture._id } },
      { new: true, runValidators: false }
    );

    if (!course) {
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }

    return res.status(201).json({
      success: true,
      lecture,
      message: "Lecture created successfully",
    });
  } catch (error) {
    console.log("Error creating lecture:", error);
    return res.status(500).json({
      message: "Failed to create Lecture",
      success: false,
      error: error.message,
    });
  }
};

export const getCourseLecture = async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId).populate("lectures");
    if (!course) {
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }
    return res.status(200).json({
      success: true,
      lectures: course.lectures,
    });
  } catch (error) {
    console.log("Error getting lectures:", error);
    return res.status(500).json({
      message: "Failed to get Lectures",
      success: false,
      error: error.message,
    });
  }
};

export const editLecture = async (req, res) => {
  try {
    const { lectureTitle, content, topImage, videoInfo, isPreviewFree } =
      req.body;
    const { courseId, lectureId } = req.params;
    const lecture = await Lecture.findById(lectureId);
    if (!lecture) {
      return res.status(404).json({
        message: "Lecture not found!",
      });
    }
    //update lecture
    if (lectureTitle) lecture.lectureTitle = lectureTitle;
    if (content !== undefined) lecture.content = content;
    if (topImage) {
      lecture.topImage = topImage;
    }
    if (videoInfo?.videoUrl) lecture.videoUrl = videoInfo.videoUrl;
    if (videoInfo?.publicId) lecture.publicId = videoInfo.publicId;
    lecture.isPreviewFree = isPreviewFree;

    await lecture.save();

    const course = await Course.findById(courseId);
    if (course && !course.lectures.includes(lecture._id)) {
      course.lectures.push(lecture._id);
      await course.save();
    }
    return res.status(200).json({
      success: true,
      lecture,
      message: "Lecture updated successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to edit lectures",
      success: false,
    });
  }
};

export const removeLecture = async (req, res) => {
  try {
    const { lectureId } = req.params;
    const lecture = await Lecture.findByIdAndDelete(lectureId);
    if (!lecture) {
      return res.status(404).json({
        message: "Lecture not found!",
      });
    }
    //Remove the lecture refference from the associated course
    await Course.updateOne(
      { lectures: lectureId }, //find the course that contains the lecture
      { $pull: { lectures: lectureId } } // Remove the lectures id from the lectures array
    );
    return res.status(200).json({
      success: true,
      message: "Lecture removed successfully",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to remove lecture",
    });
  }
};

export const togglePublishedCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { publish } = req.query; // true , false
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        message: "Course not found!",
      });
    }

    // Update only the isPublished field to avoid validation issues
    const updatedCourse = await Course.findByIdAndUpdate(
      courseId,
      { isPublished: !course.isPublished },
      { new: true, runValidators: false }
    );

    const statusMessage = updatedCourse.isPublished
      ? "Published"
      : "Unpublished";
    return res.status(200).json({
      success: true,
      message: `Course is ${statusMessage}`,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to update status",
    });
  }
};

export const enrollCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.id;

    // Check if course exists and is published
    const course = await Course.findById(courseId).populate("lectures");
    if (!course) {
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }

    if (!course.isPublished) {
      return res.status(400).json({
        message: "Course is not published",
        success: false,
      });
    }

    // Check if user is already enrolled
    if (course.enrolledStudents.includes(userId)) {
      return res.status(400).json({
        message: "Already enrolled in this course",
        success: false,
      });
    }

    // Add student to course
    course.enrolledStudents.push(userId);
    await course.save();

    // Add course to user's enrolled courses
    const { User } = await import("../models/user.model.js");
    await User.findByIdAndUpdate(userId, {
      $addToSet: { enrolledCourses: courseId },
    });

    // Initialize course progress
    const firstLecture = course.lectures[0];
    await CourseProgress.create({
      student: userId,
      course: courseId,
      currentLecture: firstLecture ? firstLecture._id : null,
      completedLectures: [],
      isCompleted: false,
      progress: 0,
    });

    return res.status(200).json({
      message: "Successfully enrolled in course",
      success: true,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to enroll in course",
      success: false,
    });
  }
};

export const getEnrolledCourses = async (req, res) => {
  try {
    const userId = req.id;
    const { User } = await import("../models/user.model.js");

    const user = await User.findById(userId).populate({
      path: "enrolledCourses",
      populate: {
        path: "creator",
        select: "name",
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    return res.status(200).json({
      success: true,
      courses: user.enrolledCourses,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to get enrolled courses",
      success: false,
    });
  }
};

// Get course progress for a specific student and course
export const getCourseProgress = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.id;

    const progress = await CourseProgress.findOne({
      student: userId,
      course: courseId,
    });

    if (!progress) {
      return res.status(404).json({
        message: "Progress not found",
        success: false,
      });
    }

    // Ensure completedLectures are returned as strings for frontend consistency
    const progressData = {
      ...progress.toObject(),
      completedLectures: progress.completedLectures.map(id => id.toString()),
      currentLecture: progress.currentLecture ? progress.currentLecture.toString() : null
    };

    return res.status(200).json({
      success: true,
      progress: progressData,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to get course progress",
      success: false,
    });
  }
};

// Mark lecture as completed and unlock next lecture
export const markLectureComplete = async (req, res) => {
  try {
    const { courseId, lectureId } = req.params;
    const userId = req.id;

    console.log("Mark lecture complete request:", {
      courseId,
      lectureId,
      userId,
    });

    // Get course with lectures
    const course = await Course.findById(courseId).populate("lectures");
    if (!course) {
      console.log("Course not found:", courseId);
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }

    // Find course progress
    let progress = await CourseProgress.findOne({
      student: userId,
      course: courseId,
    });

    console.log("Found progress:", progress);

    if (!progress) {
      console.log("Progress not found, creating new one");

      // Create new progress record
      const firstLecture = course.lectures[0];
      progress = await CourseProgress.create({
        student: userId,
        course: courseId,
        currentLecture: firstLecture ? firstLecture._id : null,
        completedLectures: [],
        isCompleted: false,
        progress: 0,
      });

      console.log("New progress created:", progress);
    }

    // Check if lecture is already completed
    const isAlreadyCompleted = progress.completedLectures.some(
      (completedId) => completedId.toString() === lectureId.toString()
    );

    if (isAlreadyCompleted) {
      console.log("Lecture already completed, returning current progress");
      
      // Return progress with consistent data format (string IDs)
      const progressData = {
        ...progress.toObject(),
        completedLectures: progress.completedLectures.map(id => id.toString()),
        currentLecture: progress.currentLecture ? progress.currentLecture.toString() : null
      };
      
      return res.status(200).json({
        success: true,
        message: "Lecture already completed",
        progress: progressData,
      });
    }

    // Add lecture to completed lectures (ensure it's stored as ObjectId)
    progress.completedLectures.push(lectureId);

    console.log(
      "Added lecture to completed list. Total completed:",
      progress.completedLectures.length
    );
    console.log(
      "Completed lecture IDs:",
      progress.completedLectures.map((id) => id.toString())
    );

    // Find current lecture index
    const currentLectureIndex = course.lectures.findIndex(
      (lecture) => lecture._id.toString() === lectureId
    );

    // Set next lecture as current if available
    if (currentLectureIndex < course.lectures.length - 1) {
      progress.currentLecture = course.lectures[currentLectureIndex + 1]._id;
    }

    // Calculate progress percentage
    const totalLectures = course.lectures.length;
    const completedCount = progress.completedLectures.length;
    progress.progress = Math.round((completedCount / totalLectures) * 100);

    // Check if course is completed
    if (completedCount === totalLectures) {
      progress.isCompleted = true;
      progress.completedAt = new Date();
    }

    await progress.save();

    console.log("Progress saved successfully:", progress);

    // Return progress with consistent data format (string IDs)
    const progressData = {
      ...progress.toObject(),
      completedLectures: progress.completedLectures.map(id => id.toString()),
      currentLecture: progress.currentLecture ? progress.currentLecture.toString() : null
    };

    return res.status(200).json({
      success: true,
      message: "Lecture marked as completed",
      progress: progressData,
    });
  } catch (error) {
    console.log("Error in markLectureComplete:", error);
    return res.status(500).json({
      message: "Failed to mark lecture as completed",
      success: false,
      error: error.message,
    });
  }
};

// Get completed courses for a student
export const getCompletedCourses = async (req, res) => {
  try {
    const userId = req.id;

    const completedCourses = await CourseProgress.find({
      student: userId,
      isCompleted: true,
    }).populate({
      path: "course",
      populate: {
        path: "creator",
        select: "name",
      },
    });

    return res.status(200).json({
      success: true,
      courses: completedCourses.map((progress) => progress.course),
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to get completed courses",
      success: false,
    });
  }
};

// Initialize progress for existing enrollments (utility function)
export const initializeExistingEnrollments = async (req, res) => {
  try {
    const { User } = await import("../models/user.model.js");

    // Get all users with enrolled courses
    const users = await User.find({
      enrolledCourses: { $exists: true, $ne: [] },
    }).populate("enrolledCourses");

    let initialized = 0;

    for (const user of users) {
      for (const course of user.enrolledCourses) {
        // Check if progress already exists
        const existingProgress = await CourseProgress.findOne({
          student: user._id,
          course: course._id,
        });

        if (!existingProgress) {
          // Get course with lectures
          const courseWithLectures = await Course.findById(course._id).populate(
            "lectures"
          );
          const firstLecture = courseWithLectures.lectures[0];

          await CourseProgress.create({
            student: user._id,
            course: course._id,
            currentLecture: firstLecture ? firstLecture._id : null,
            completedLectures: [],
            isCompleted: false,
            progress: 0,
          });
          initialized++;
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: `Initialized progress for ${initialized} enrollments`,
      initialized,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to initialize existing enrollments",
      success: false,
    });
  }
};

export const removeCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.id;

    // Check if course exists and user is the creator
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        message: "Course not found",
        success: false,
      });
    }

    // Check if user is the creator of the course
    if (course.creator.toString() !== userId) {
      return res.status(403).json({
        message: "You are not authorized to delete this course",
        success: false,
      });
    }

    // Remove course from all enrolled students
    const { User } = await import("../models/user.model.js");
    await User.updateMany(
      { enrolledCourses: courseId },
      { $pull: { enrolledCourses: courseId } }
    );

    // Delete all course progress records
    await CourseProgress.deleteMany({ course: courseId });

    // Delete all lectures associated with the course
    const { Lecture } = await import("../models/lecture.model.js");
    await Lecture.deleteMany({ _id: { $in: course.lectures } });

    // Delete the course
    await Course.findByIdAndDelete(courseId);

    return res.status(200).json({
      message: "Course deleted successfully",
      success: true,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Failed to delete course",
      success: false,
    });
  }
};

export const trackProgress = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.id;
    const { completedLectures, totalLectures } = req.body;

    // Validate input
    if (
      !Array.isArray(completedLectures) ||
      typeof totalLectures !== "number"
    ) {
      return res.status(400).json({
        message: "Invalid progress data",
        success: false,
      });
    }

    // Find or create course progress entry
    let progress = await CourseProgress.findOne({ courseId, userId });
    if (!progress) {
      progress = await CourseProgress.create({
        courseId,
        userId,
        completedLectures,
        totalLectures,
      });
    } else {
      // Update existing progress
      progress.completedLectures = completedLectures;
      progress.totalLectures = totalLectures;
      await progress.save();
    }

    return res.status(200).json({
      success: true,
      progress,
      message: "Progress tracked successfully",
    });
  } catch (error) {
    console.log("Error tracking progress:", error);
    return res.status(500).json({
      message: "Failed to track progress",
      success: false,
      error: error.message,
    });
  }
};
