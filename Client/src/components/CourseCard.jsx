import { useState, useEffect } from "react";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "@/lib/api";
import { toast } from "sonner";
import { getDefaultImage } from "@/lib/defaultImages";
import { Check } from "lucide-react";

const CourseCard = ({ course }) => {
  const navigate = useNavigate();
  const { user } = useSelector((store) => store.auth);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(
    course.enrolledStudents?.includes(user?._id) || false
  );

  // Update enrollment status when user or course data changes
  useEffect(() => {
    setIsEnrolled(course.enrolledStudents?.includes(user?._id) || false);
  }, [user?._id, course.enrolledStudents]);

  const handleEnroll = async (e) => {
    e.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }

    if (isEnrolled) {
      toast.info("You are already enrolled in this course");
      return;
    }

    setIsEnrolling(true);
    try {
      const response = await api.post(`/api/v1/course/${course._id}/enroll`);
      if (response.data.success) {
        setIsEnrolled(true);
        toast.success("Successfully enrolled in the course!");
      }
    } catch (error) {
      console.error("Error enrolling in course:", error);
      toast.error(
        error.response?.data?.message || "Failed to enroll in course"
      );
    } finally {
      setIsEnrolling(false);
    }
  };

  return (
    <Card key={course._id} className="bg-white shadow-lg">
      <img
        src={course.courseThumbnail || getDefaultImage("course")}
        alt={course.courseTitle || "Course thumbnail"}
        className="w-full h-48 object-cover"
      />
      <div className="p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-3">
          {course.courseTitle}
        </h2>
        <p className="text-gray-600 mb-4">{course.subTitle}</p>

        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">
              {course.enrolledStudents?.length || 0} students enrolled
            </span>
            <span className="text-sm text-gray-500">{course.courseLevel}</span>
          </div>

          <div className="flex space-x-2">
            <Button
              onClick={() =>
                navigate(user ? `/courses/${course._id}` : "/login")
              }
              variant="outline"
              className="flex-1"
            >
              Learn More
            </Button>

            {user?.role === "student" && (
              <Button
                onClick={handleEnroll}
                disabled={isEnrolling || isEnrolled}
                className={`flex-1 ${
                  isEnrolled
                    ? "bg-green-500 hover:bg-green-500 cursor-not-allowed"
                    : "bg-blue-500 hover:bg-blue-600"
                }`}
              >
                {isEnrolling ? (
                  "Enrolling..."
                ) : isEnrolled ? (
                  <span className="flex items-center gap-1">
                    <Check size={16} />
                    Enrolled
                  </span>
                ) : (
                  "Enroll"
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

export default CourseCard;
