import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setLecture } from "@/redux/lectureSlice";
import api from "@/lib/api";
import { useRoutePrefix } from "@/lib/routeUtils";
import { Edit, Loader2 } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

const CreateLecture = () => {
  const params = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const routePrefix = useRoutePrefix();
  const [lectureTitle, setLectureTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const { lecture } = useSelector((store) => store.lecture);

  const createLectureHandler = async () => {
    if (!lectureTitle.trim()) {
      toast.error("Lecture title is required");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post(
        `/api/v1/course/${params?.courseId}/lecture`,
        { lectureTitle: lectureTitle.trim() },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setLectureTitle(""); // Clear the input after successful creation
        // Add the new lecture to the Redux state
        dispatch(setLecture([...lecture, res.data.lecture]));
      } else {
        toast.error(res.data.message || "Something went wrong");
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || "Failed to create lecture");
    } finally {
      setLoading(false);
    }
  };
  const getLectures = useCallback(async () => {
    try {
      const res = await api.get(`/api/v1/course/${params.courseId}/lecture`);
      if (res.data.success) {
        dispatch(setLecture(res.data.lectures));
      }
    } catch (error) {
      console.log(error);
    }
  }, [params.courseId, dispatch]);

  useEffect(() => {
    getLectures();
  }, [getLectures]);
  return (
    <div className="p-4 md:p-10 md:pr-20 h-screen">
      <h1 className="text-2xl font-bold mb-2">
        Lets Add <span className="text-blue-600">Lectures</span>
      </h1>
      <p className="text-gray-600 mb-4">
        Create engaging lectures with markdown content, optional images, and
        interactive elements. Focus on text-based content for better
        accessibility and faster loading.
      </p>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h3 className="font-semibold text-blue-800 mb-2">
          📝 New Lecture Format
        </h3>
        <p className="text-blue-700 text-sm">
          Lectures now support rich markdown content with optional top images.
          After creating a lecture, you can add detailed content, code examples,
          and formatting to make your lessons more engaging.
        </p>
      </div>
      <div className="mt-10 space-y-5">
        <div>
          <Label>Title</Label>
          <Input
            type="text"
            placeholder="Your Lecture Name"
            className="bg-white"
            value={lectureTitle}
            onChange={(e) => setLectureTitle(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => navigate(`${routePrefix}/course/${params.courseId}`)}
            variant="outline"
          >
            Back to Course
          </Button>
          <Button
            disabled={loading}
            onClick={createLectureHandler}
            className="bg-gray-800 hover:bg-gray-800"
          >
            {loading ? (
              <>
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                Please wait
              </>
            ) : (
              "Create Lecture"
            )}
          </Button>
        </div>
      </div>
      <div className="mt-10">
        {lecture?.map((lecture, index) => {
          return (
            <div
              key={index}
              className="flex items-center justify-between bg-[#F7F9FA] px-4 py-2 rounded-md my-2"
            >
              <h1 className="font-bold text-gray-800">
                Lecture - {index + 1}: {lecture.lectureTitle}
              </h1>
              <Edit
                onClick={() => navigate(`${lecture._id}`)}
                size={20}
                className="cursor-pointer text-gray-600 hover:text-blue-600"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CreateLecture;
