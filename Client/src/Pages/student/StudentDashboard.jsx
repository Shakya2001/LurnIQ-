import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { toast } from "sonner";
import { getDefaultImage } from "@/lib/defaultImages";

const StudentDashboard = () => {
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [completedCoursesCount, setCompletedCoursesCount] = useState(0);
  const navigate = useNavigate();

  const fetchEnrolledCourses = async () => {
    try {
      const response = await api.get("/api/v1/course/enrolled");
      if (response.data.success) {
        setEnrolledCourses(response.data.courses);
      }
    } catch (error) {
      console.error("Error fetching enrolled courses:", error);
    }
  };

  const fetchAvailableCourses = async () => {
    try {
      const response = await api.get("/api/v1/course/published-courses");
      if (response.data.success) {
        setAvailableCourses(response.data.courses);
      }
    } catch (error) {
      console.error("Error fetching available courses:", error);
    }
  };

  const fetchCompletedCourses = async () => {
    try {
      const response = await api.get("/api/v1/course/completed");
      if (response.data.success) {
        setCompletedCoursesCount(response.data.courses.length);
      }
    } catch (error) {
      console.error("Error fetching completed courses:", error);
    }
  };

  useEffect(() => {
    fetchEnrolledCourses();
    fetchAvailableCourses();
    fetchCompletedCourses();
  }, []);

  const handleEnrollCourse = async (courseId) => {
    try {
      const response = await api.post(`/api/v1/course/${courseId}/enroll`);
      if (response.data.success) {
        toast.success("Successfully enrolled in the course!");
        fetchEnrolledCourses();
        fetchCompletedCourses(); // Refresh completed courses count
      }
    } catch (error) {
      console.error("Error enrolling in course:", error);
      toast.error(
        error.response?.data?.message || "Failed to enroll in course"
      );
    }
  };

  const isEnrolled = (courseId) => {
    return enrolledCourses.some((course) => course._id === courseId);
  };
  return (
    <div className="p-8 bg-white min-h-screen">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8">
          Student Dashboard
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-blue-100 p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-blue-800 mb-2">
              Enrolled Courses
            </h2>
            <p className="text-3xl font-bold text-blue-600">
              {enrolledCourses.length}
            </p>
            <p className="text-sm text-gray-600">Active Enrollments</p>
          </div>

          <div className="bg-green-100 p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-green-800 mb-2">
              Completed Courses
            </h2>
            <p className="text-3xl font-bold text-green-600">
              {completedCoursesCount}
            </p>
            <p className="text-sm text-gray-600">Finished Courses</p>
          </div>

          {/* <div className="bg-purple-100 p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold text-purple-800 mb-2">
              Learning Hours
            </h2>
            <p className="text-3xl font-bold text-purple-600">0</p>
            <p className="text-sm text-gray-600">Total Hours</p>
          </div> */}
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Continue Learning
          </h2>

          {enrolledCourses.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">
                You haven&apos;t enrolled in any courses yet.
              </p>
              <button
                onClick={() => navigate("/courses")}
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg"
              >
                Browse Courses
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {enrolledCourses.map((course) => (
                <div
                  key={course._id}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="mb-4">
                    {course.courseThumbnail ? (
                      <img
                        src={course.courseThumbnail}
                        alt={course.courseTitle}
                        className="w-full h-32 object-cover rounded-md"
                      />
                    ) : (
                      <img
                        src={getDefaultImage("course")}
                        alt={course.courseTitle}
                        className="w-full h-32 object-cover rounded-md"
                      />
                    )}
                  </div>

                  <h3 className="font-semibold text-gray-800 mb-2">
                    {course.courseTitle}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    {course.subTitle}
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    Instructor: {course.creator?.name || "Unknown"}
                  </p>

                  <button
                    onClick={() => navigate(`/courses/${course._id}`)}
                    className="w-full bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-md"
                  >
                    Continue Learning
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Available Courses
          </h2>

          {availableCourses.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">
                No courses available at the moment.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableCourses.slice(0, 6).map((course) => (
                <div
                  key={course._id}
                  className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="mb-4">
                    {course.courseThumbnail ? (
                      <img
                        src={course.courseThumbnail}
                        alt={course.courseTitle}
                        className="w-full h-32 object-cover rounded-md"
                      />
                    ) : (
                      <img
                        src={getDefaultImage("course")}
                        alt={course.courseTitle}
                        className="w-full h-32 object-cover rounded-md"
                      />
                    )}
                  </div>

                  <h3 className="font-semibold text-gray-800 mb-2">
                    {course.courseTitle}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    {course.subTitle}
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    {course.enrolledStudents?.length || 0} students enrolled
                  </p>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => navigate(`/courses/${course._id}`)}
                      className="flex-1 bg-gray-500 hover:bg-gray-600 text-white py-2 px-4 rounded-md"
                    >
                      View Details
                    </button>

                    {!isEnrolled(course._id) && (
                      <button
                        onClick={() => handleEnrollCourse(course._id)}
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-md"
                      >
                        Enroll
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="text-center mt-6">
            <button
              onClick={() => navigate("/courses")}
              className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg"
            >
              View All Courses
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Quick Actions
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
              <h3 className="font-semibold text-gray-700 mb-2">
                Browse Courses
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Explore available courses to enroll
              </p>
              <button
                onClick={() => navigate("/courses")}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Browse Courses
              </button>
            </div>

            <div className="border rounded-lg p-4 hover:bg-gray-50 transition-colors">
              <h3 className="font-semibold text-gray-700 mb-2">
                Learning Goals
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Set and track your learning goals
              </p>
              <button
                onClick={() => navigate("/learning-goals")}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
              >
                Manage Goals
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
