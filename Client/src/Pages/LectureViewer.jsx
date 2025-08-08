import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, BookOpen, Video, Lock, CheckCircle } from "lucide-react";
import { useSelector } from "react-redux";
import ReactPlayer from "react-player";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import SmartContentRenderer from "@/components/SmartContentRenderer";
import api from "@/lib/api";
import { toast } from "sonner";
import FloatingChatbot from "@/components/FloatingChatbot";

const LectureViewer = () => {
  const { courseId, lectureId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((store) => store.auth);
  const [lecture, setLecture] = useState(null);
  const [courseLectures, setCourseLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [courseProgress, setCourseProgress] = useState(null);
  const [progressLoaded, setProgressLoaded] = useState(false);

  useEffect(() => {
    const fetchLecture = async () => {
      try {
        setLoading(true);

        // Get all lectures for the course
        const lecturesRes = await api.get(`/api/v1/course/${courseId}/lecture`);
        if (lecturesRes.data.success) {
          setCourseLectures(lecturesRes.data.lectures);
          const currentLecture = lecturesRes.data.lectures.find(
            (lec) => lec._id === lectureId
          );
          setLecture(currentLecture);
        }

        // Check if user is enrolled
        const courseRes = await api.get(`/api/v1/course/${courseId}`);
        if (courseRes.data.success) {
          const enrolled = courseRes.data.course.enrolledStudents?.includes(
            user?._id
          );
          setIsEnrolled(enrolled);

          // Get course progress if enrolled
          if (enrolled) {
            try {
              const progressRes = await api.get(
                `/api/v1/course/${courseId}/progress`
              );
              if (progressRes.data.success) {
                setCourseProgress(progressRes.data.progress);
              }
            } catch (error) {
              console.error("Error fetching progress:", error);
              // Set empty progress if fetch fails to avoid infinite loading
              setCourseProgress({
                completedLectures: [],
                currentLecture: null,
                isCompleted: false,
                progress: 0,
              });
            }
          } else {
            // If not enrolled, set progress as loaded (no progress to fetch)
            setCourseProgress(null);
          }
          setProgressLoaded(true);
        }
      } catch (error) {
        console.error("Error fetching lecture:", error);
        toast.error("Failed to load lecture");
      } finally {
        setLoading(false);
      }
    };

    fetchLecture();
  }, [courseId, lectureId, user?._id]);

  const currentLectureIndex = courseLectures.findIndex(
    (lec) => lec._id === lectureId
  );

  const nextLecture = courseLectures[currentLectureIndex + 1];
  const prevLecture = courseLectures[currentLectureIndex - 1];

  const handleNavigateToLecture = (newLectureId) => {
    navigate(`/courses/${courseId}/lecture/${newLectureId}`);
  };

  const handleMarkComplete = async () => {
    try {
      console.log("=== MARKING LECTURE COMPLETE ===");
      console.log("CourseId:", courseId);
      console.log("LectureId:", lectureId);
      console.log("Current progress before:", courseProgress);

      const response = await api.post(
        `/api/v1/course/${courseId}/lecture/${lectureId}/complete`
      );
      console.log("Mark complete response:", response.data);

      if (response.data.success) {
        const newProgress = response.data.progress;
        console.log("New progress received:", newProgress);
        console.log("New completed lectures:", newProgress.completedLectures);

        // Update the course progress state immediately and force re-render
        setCourseProgress(newProgress);
        console.log("State updated with:", newProgress);

        console.log("=== CHECKING COMPLETION STATE ===");
        const isNowCompleted = newProgress.completedLectures.includes(lectureId);
        console.log("Is lecture completed now?", isNowCompleted);

        // Show appropriate message based on whether it was already completed
        if (response.data.message === "Lecture already completed") {
          toast.success("Lecture is already completed!");
        } else {
          toast.success("Lecture marked as completed!");
        }

        // If course is completed, show completion message
        if (newProgress.isCompleted) {
          toast.success("🎉 Congratulations! You've completed the course!");
        }
      }
    } catch (error) {
      console.error("Error marking lecture complete:", error);
      console.error("Error response:", error.response?.data);
      console.error("Error status:", error.response?.status);

      const errorMessage =
        error.response?.data?.message || "Failed to mark lecture as completed";
      toast.error(errorMessage);
    }
  };

  // Check if user can access this lecture
  const canAccessLecture = () => {
    // If not enrolled, check if it's a preview lecture
    if (!isEnrolled) return lecture?.isPreviewFree || false;

    // If enrolled but progress not loaded yet, don't block access
    if (!progressLoaded) return true;

    // If no progress exists, only first lecture is accessible
    if (!courseProgress) return currentLectureIndex === 0;

    // First lecture is always accessible
    if (currentLectureIndex === 0) return true;

    // Check if previous lecture is completed
    const prevLectureId = courseLectures[currentLectureIndex - 1]?._id;
    return courseProgress.completedLectures.includes(prevLectureId);
  };

  // Check if next lecture can be accessed
  const canAccessNextLecture = () => {
    if (!nextLecture) return false;

    // If not enrolled, only preview lectures are accessible
    if (!isEnrolled) return nextLecture.isPreviewFree || false;

    // If no progress, only first lecture is accessible (next would be second)
    if (!courseProgress?.completedLectures) return false;

    // Next lecture is accessible if current lecture is completed
    return courseProgress.completedLectures.includes(lectureId);
  };

  const isLectureCompleted = () => {
    if (!courseProgress?.completedLectures) return false;

    // Check if current lecture is completed
    return courseProgress.completedLectures.includes(lectureId);
  };

  const isLastLecture = () => {
    return currentLectureIndex === courseLectures.length - 1;
  };

  if (loading || !progressLoaded) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!lecture) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Lecture Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600">
              The requested lecture could not be found.
            </p>
            <Button
              onClick={() => navigate(`/courses/${courseId}`)}
              className="mt-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Course
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!canAccessLecture()) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Lock className="mr-2 h-5 w-5" />
              Lecture Locked
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              {!isEnrolled
                ? "You need to enroll in this course to access this lecture."
                : "Complete the previous lecture to unlock this one."}
            </p>
            <Button
              onClick={() => navigate(`/courses/${courseId}`)}
              className="mt-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Course
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={() => navigate(`/courses/${courseId}`)}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Course
        </Button>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          {lecture.lectureTitle}
        </h1>
        <p className="text-gray-600">
          Lecture {currentLectureIndex + 1} of {courseLectures.length}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-3">
          <Card>
            <CardContent className="p-6">
              {/* Video Player (if available) */}
              {lecture.videoUrl && (
                <div className="mb-6">
                  <div className="flex items-center mb-2">
                    <Video className="mr-2 h-5 w-5 text-gray-600" />
                    <span className="text-sm text-gray-600">Video Content</span>
                  </div>
                  <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                    <ReactPlayer
                      width="100%"
                      height="100%"
                      url={lecture.videoUrl}
                      controls={true}
                    />
                  </div>
                </div>
              )}

              {/* Text Content */}
              <div className="flex items-center mb-4">
                <BookOpen className="mr-2 h-5 w-5 text-gray-600" />
                <span className="text-sm text-gray-600">Lecture Content</span>
              </div>

              <MarkdownRenderer content={lecture.content} />


              {lecture.topImage?.url && (
                <div className="mb-4">
                  <img
                    src={lecture.topImage.url}
                    alt="Lecture image"
                    className="w-full max-w-2xl mx-auto rounded-lg shadow-sm"
                  />
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-between items-center mt-8 pt-6 border-t">
                <div>
                  {prevLecture && (
                    <Button
                      variant="outline"
                      onClick={() => handleNavigateToLecture(prevLecture._id)}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Previous: {prevLecture.lectureTitle}
                    </Button>
                  )}
                </div>
                <div className="flex space-x-2">
                  {isEnrolled && !isLectureCompleted() && (
                    <Button
                      onClick={handleMarkComplete}
                      variant="outline"
                      className="bg-green-50 hover:bg-green-100 text-green-700 border-green-200"
                    >
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Mark Complete
                    </Button>
                  )}
                  {isEnrolled && isLectureCompleted() && (
                    <div className="flex items-center px-4 py-2 bg-green-100 text-green-800 rounded-md border border-green-200">
                      <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">Completed</span>
                    </div>
                  )}
                  {nextLecture && (
                    <Button
                      onClick={() => handleNavigateToLecture(nextLecture._id)}
                      disabled={!canAccessNextLecture()}
                    >
                      Next: {nextLecture.lectureTitle}
                      <ArrowLeft className="ml-2 h-4 w-4 rotate-180" />
                    </Button>
                  )}
                  {isLastLecture() &&
                    isEnrolled &&
                    !courseProgress?.isCompleted && (
                      <Button
                        onClick={handleMarkComplete}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Finish Course
                      </Button>
                    )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - Course Navigation */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Course Content</CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-2">
                {courseLectures.map((lec, index) => {
                  const isCompleted = courseProgress?.completedLectures.includes(lec._id) || false;
                  const isAccessible = !isEnrolled
                    ? lec.isPreviewFree
                    : index === 0 ||
                      courseProgress?.completedLectures.includes(courseLectures[index - 1]?._id);
                  const isLocked = isEnrolled && !isAccessible;

                  return (
                    <div
                      key={lec._id}
                      className={`p-3 rounded-lg transition-colors ${
                        lec._id === lectureId
                          ? "bg-blue-100 border-l-4 border-blue-500"
                          : isLocked
                            ? "bg-gray-50 opacity-60"
                            : "hover:bg-gray-50 cursor-pointer"
                      }`}
                      onClick={() =>
                        !isLocked && handleNavigateToLecture(lec._id)
                      }
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center">
                            <p className="text-sm font-medium text-gray-900">
                              {index + 1}. {lec.lectureTitle}
                            </p>
                            {isCompleted && (
                              <CheckCircle className="h-4 w-4 text-green-500 ml-2" />
                            )}
                            {isLocked && (
                              <Lock className="h-4 w-4 text-gray-400 ml-2" />
                            )}
                          </div>
                          <div className="flex items-center mt-1">
                            {lec.videoUrl && (
                              <Video className="h-3 w-3 text-gray-500 mr-1" />
                            )}
                            <BookOpen className="h-3 w-3 text-gray-500 mr-1" />
                            {lec.isPreviewFree && (
                              <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded">
                                Free
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <FloatingChatbot />
    </div>
  );
};

export default LectureViewer;
