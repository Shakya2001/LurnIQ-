import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import api from "@/lib/api";
import { ArrowLeft, Lock, PlayCircle, BookOpen, Check } from "lucide-react";
import { useEffect, useState } from "react";
import ReactPlayer from "react-player";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { getDefaultImage } from "@/lib/defaultImages";
import FloatingChatbot from "@/components/FloatingChatbot";
import ReactMarkdown from "react-markdown";

const CourseDetails = () => {
  const navigate = useNavigate();
  const params = useParams();
  const courseId = params.courseId;
  const { user } = useSelector((store) => store.auth);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseLecture, setCourseLecture] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [courseProgress, setCourseProgress] = useState(null);

  useEffect(() => {
    const fetchCourseDetails = async () => {
      try {
        const res = await api.get(`/api/v1/course/${courseId}`);
        if (res.data.success) {
          setSelectedCourse(res.data.course);
          const enrolled = res.data.course.enrolledStudents?.includes(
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
            }
          }
        }
      } catch (error) {
        console.log(error);
      }
    };

    const getCourseLecture = async () => {
      try {
        const res = await api.get(`/api/v1/course/${courseId}/lecture`);
        if (res.data.success) {
          setCourseLecture(res.data.lectures);
        }
      } catch (error) {
        console.log(error);
      }
    };

    fetchCourseDetails();
    getCourseLecture();
  }, [courseId, user]);

  const handleEnrollment = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    setIsEnrolling(true);
    try {
      const response = await api.post(`/api/v1/course/${courseId}/enroll`);
      if (response.data.success) {
        setIsEnrolled(true);
        toast.success("Successfully enrolled in the module!");

        // Fetch course progress after enrollment
        try {
          const progressRes = await api.get(
            `/api/v1/course/${courseId}/progress`
          );
          if (progressRes.data.success) {
            setCourseProgress(progressRes.data.progress);
          }
        } catch (error) {
          console.error("Error fetching progress after enrollment:", error);
        }
      }
    } catch (error) {
      console.error("Error enrolling in module:", error);
      toast.error(
        error.response?.data?.message || "Failed to enroll in module"
      );
    } finally {
      setIsEnrolling(false);
    }
  };

  if (!selectedCourse) {
    return (
      <div className="bg-gray-100 md:p-10 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading module details...</p>
        </div>
      </div>
    );
  }
  return (
    <div className="bg-gray-100 md:p-10 ">
      <Card className="max-w-7xl rounded-md mx-auto bg-white shadow-md pt-5 mt-14">
        {/* Header section */}
        <div className="px-4 py-1">
          <div className="flex justify-between items-center">
            <div className="flex gap-2 items-center">
              <Button
                size="icon"
                variant="outline"
                className="rounded-full"
                onClick={() => navigate(-1)}
              >
                <ArrowLeft size={16} />
              </Button>
              <h1 className="md:text-2xl font-bold text-gray-800">
                {selectedCourse.courseTitle}
              </h1>
            </div>
            <div className="flex space-x-4">
              {user?.role === "student" && (
                <Button
                  onClick={handleEnrollment}
                  disabled={isEnrolling || isEnrolled}
                  className={`${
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
                    "Enroll Now"
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>
        {/* Course overview section */}
        <div className="p-6">
          <div className="flex flex-col lg:flex-row lg:space-x-8">
            <img
              src={selectedCourse.courseThumbnail || getDefaultImage("course")}
              alt={selectedCourse.courseTitle || "Course thumbnail"}
              className="w-full lg:w-1/3 rounded-md mb-4 lg:mb-0"
            />
            <div>
              <p className="text-gray-800 mb-4 font-semibold capitalize">
                {selectedCourse.subTitle}
              </p>
              <p
                className="mb-4 text-gray-700"
                dangerouslySetInnerHTML={{ __html: selectedCourse.description }}
              />
              

              
            </div>
          </div>
        </div>
        {/* Course Details Section */}
        <div className="  p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">
            What You&apos;ll Learn
          </h2>
          {selectedCourse.whatYouWillLearn &&
          selectedCourse.whatYouWillLearn.length > 0 ? (
            <ul className="list-disc pl-5 space-y-2 text-gray-700">
              {selectedCourse.whatYouWillLearn.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <ul className="list-disc pl-5 space-y-2 text-gray-700">
              <li>Build dynamic web applications with React and Node.js</li>
              <li>Deploy websites with modern tools like Vercel and Netlify</li>
              <li>Understand REST APIs and database integration</li>
            </ul>
          )}

          <h2 className="text-xl font-bold text-gray-800 mt-6 mb-4">
            Requirements
          </h2>
          <p className="text-gray-700">
            {selectedCourse.requirements ||
              "Basic programming knowledge is helpful but not required."}
          </p>

          <h2 className="text-xl font-bold text-gray-800 mt-6 mb-4">
            Who This Module is For
          </h2>
          <p className="text-gray-700">
            {selectedCourse.whoThisCourseIsFor ||
              "Beginners, aspiring developers, and professionals looking to upgrade skills."}
          </p>

          {/* Course Topics Section */}
          {selectedCourse.topics && selectedCourse.topics.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-bold text-gray-800 mb-4">
                Course Topics
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {selectedCourse.topics.map((topic, index) => (
                  <div key={index} className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex items-center mb-3">
                      <span className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-3">
                        {index + 1}
                      </span>
                      <h3 className="font-semibold text-gray-800">
                        {topic.title}
                      </h3>
                    </div>
                    {topic.image && (
                      <img
                        src={topic.image}
                        alt={topic.title}
                        className="w-full h-32 object-cover rounded-md mb-3"
                      />
                    )}
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {topic.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        {/* course lectures */}
        {courseLecture?.length == 0 ? null : (
          <div className="flex flex-col md:flex-row justify-between gap-10 p-6">
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-800">
                Module Curriculum
              </h2>
              <p className="text-gray-700 italic my-2">
                {courseLecture?.length} Parts
              </p>
              <div className="space-y-4">
                {courseLecture?.map((lecture, index) => {
                  const isCompleted =
                    courseProgress?.completedLectures.includes(lecture._id) ||
                    false;
                  const isAccessible = !isEnrolled
                    ? lecture.isPreviewFree
                    : index === 0 ||
                      courseProgress?.completedLectures.includes(
                        courseLecture[index - 1]?._id
                      );
                  const isLocked = isEnrolled && !isAccessible;

                  return (
                    <div
                      key={index}
                      className={`flex items-center gap-3 p-4 rounded-md cursor-pointer transition-colors ${
                        isLocked
                          ? "bg-gray-100 opacity-60 cursor-not-allowed"
                          : "bg-gray-200 hover:bg-gray-300"
                      }`}
                      onClick={() => {
                        if (isLocked) {
                          toast.error(
                            "Complete the previous lecture to unlock this one"
                          );
                        } else if (lecture.isPreviewFree || isEnrolled) {
                          navigate(
                            `/courses/${courseId}/lecture/${lecture._id}`
                          );
                        } else {
                          toast.error("Please enroll to access this lecture");
                        }
                      }}
                    >
                      <span>
                        {isCompleted ? (
                          <Check size={20} className="text-green-500" />
                        ) : lecture.isPreviewFree ? (
                          <PlayCircle size={20} />
                        ) : isLocked ? (
                          <Lock size={20} className="text-gray-400" />
                        ) : (
                          <PlayCircle size={20} />
                        )}
                      </span>
                      <div className="flex-1">
                        <p
                          className={`font-medium ${isLocked ? "text-gray-500" : ""}`}
                        >
                          {lecture.lectureTitle}
                        </p>
                        <div className="flex items-center mt-1 text-sm text-gray-600">
                          {lecture.videoUrl && (
                            <span className="flex items-center mr-3">
                              <PlayCircle size={14} className="mr-1" />
                              Video
                            </span>
                          )}
                          {lecture.content && (
                            <span className="flex items-center">
                              <BookOpen size={14} className="mr-1" />
                              Text Content
                            </span>
                          )}
                        </div>
                      </div>
                      {lecture.isPreviewFree && (
                        <span className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs">
                          Free Preview
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="w-full lg:w-1/3">
              <Card>
                <CardContent className="p-4 flex flex-col">
                  {courseLecture && courseLecture[0] && (
                    <>
                      {/* Video Preview (if available) */}
                      {courseLecture[0].videoUrl && (
                        <div className="w-full aspect-video mb-4">
                          <ReactPlayer
                            width="100%"
                            height="100%"
                            url={courseLecture[0].videoUrl}
                            controls={true}
                          />
                        </div>
                      )}

                      {/* Top Image Preview (if available and no video) */}
                      {!courseLecture[0].videoUrl &&
                        courseLecture[0].topImage?.url && (
                          <div className="w-full aspect-video mb-4">
                            <img
                              src={courseLecture[0].topImage.url}
                              alt="Lecture preview"
                              className="w-full h-full object-cover rounded-lg"
                            />
                          </div>
                        )}

                      {/* Content Preview */}
                      <h1 className="text-lg font-semibold mb-2">
                        {courseLecture[0].lectureTitle}
                      </h1>
                      <Separator className="my-2" />

                      {/* Content Type Indicators */}
                      <div className="flex items-center gap-2 mb-3">
                        {courseLecture[0].videoUrl && (
                          <span className="flex items-center text-sm text-gray-600">
                            <PlayCircle size={14} className="mr-1" />
                            Video
                          </span>
                        )}
                        {courseLecture[0].content && (
                          <span className="flex items-center text-sm text-gray-600">
                            <BookOpen size={14} className="mr-1" />
                            Text Content
                          </span>
                        )}
                      </div>

                      {/* Content Preview */}
                      {courseLecture[0].content ? (
                      <div className="prose prose-sm max-w-none text-gray-600 line-clamp-3 overflow-hidden">
                        <ReactMarkdown>
                          {courseLecture[0].content.substring(0, 300) + "..."}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-gray-600 text-sm">
                        This lecture contains interactive content and materials.
                      </p>
                    )}

                    </>
                  )}
                </CardContent>
                <CardFooter className="flex p-4">
                  <Button
                    onClick={() => {
                      if (courseLecture && courseLecture[0]) {
                        if (courseLecture[0].isPreviewFree || isEnrolled) {
                          navigate(
                            `/courses/${courseId}/lecture/${courseLecture[0]._id}`
                          );
                        } else {
                          toast.error("Please enroll to access this lecture");
                        }
                      }
                    }}
                    className="w-full"
                    disabled={!courseLecture || !courseLecture[0]}
                  >
                    {courseLecture &&
                    courseLecture[0] &&
                    (courseLecture[0].isPreviewFree || isEnrolled)
                      ? "Start Module"
                      : "Enroll to Access"}
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        )}
        {/* instructor section */}
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Instructor</h2>
          <div className="flex items-center space-x-4">
            <img
              src={
                selectedCourse.creator.photoUrl ||
                getDefaultImage("profile", "instructor")
              }
              alt={selectedCourse.creator.name || "Instructor"}
              className="w-16 h-16 rounded-full"
            />
            <div>
              <h3 className="text-lg font-bold text-gray-800">
                {selectedCourse.creator.name}
              </h3>
              <p className="text-gray-600">Senior Instructor</p>
            </div>
          </div>
          <p className="text-gray-700 mt-4">
            {selectedCourse.creator.description}
          </p>
        </div>
      </Card>
      <FloatingChatbot />
    </div>
  );
};

export default CourseDetails;
