import express from "express";
import { isAuthenticated } from "../middleware/isAuthenticated.js";
import {
  createCourse,
  createLecture,
  editCourse,
  editLecture,
  getCourseById,
  getCourseLecture,
  getCreatorCourses,
  getPublishedCourse,
  removeLecture,
  togglePublishedCourse,
  enrollCourse,
  getEnrolledCourses,
  removeCourse,
  getCourseProgress,
  markLectureComplete,
  getCompletedCourses,
  initializeExistingEnrollments,
} from "../controllers/course.controller.js";
import { singleUpload } from "../middleware/multer.js";

const router = express.Router();

router.route("/").post(isAuthenticated, createCourse);
router.route("/published-courses").get(getPublishedCourse);
router.route("/enrolled").get(isAuthenticated, getEnrolledCourses);
router.route("/completed").get(isAuthenticated, getCompletedCourses);
router
  .route("/initialize-progress")
  .post(isAuthenticated, initializeExistingEnrollments);
router.route("/").get(isAuthenticated, getCreatorCourses);
router.route("/lecture/:lectureId").delete(isAuthenticated, removeLecture);
router.route("/:courseId").put(isAuthenticated, singleUpload, editCourse);
router.route("/:courseId").get(isAuthenticated, getCourseById);
router.route("/:courseId").patch(isAuthenticated, togglePublishedCourse);
router.route("/:courseId").delete(isAuthenticated, removeCourse);
router.route("/:courseId/lecture").post(isAuthenticated, createLecture);
router.route("/:courseId/lecture").get(isAuthenticated, getCourseLecture);
router
  .route("/:courseId/lecture/:lectureId")
  .post(isAuthenticated, editLecture);
router.route("/:courseId/enroll").post(isAuthenticated, enrollCourse);
router.route("/:courseId/progress").get(isAuthenticated, getCourseProgress);
router
  .route("/:courseId/lecture/:lectureId/complete")
  .post(isAuthenticated, markLectureComplete);

export default router;
