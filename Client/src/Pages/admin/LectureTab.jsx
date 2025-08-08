import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { setLecture } from "@/redux/lectureSlice";
import api from "@/lib/api";
import { useRoutePrefix } from "@/lib/routeUtils";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import MDEditor from "@uiw/react-md-editor";
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

const LectureTab = () => {
  const params = useParams();
  const { courseId, lectureId } = params;
  const { lecture } = useSelector((store) => store.lecture);
  const navigate = useNavigate();
  const routePrefix = useRoutePrefix();
  const dispatch = useDispatch();

  const selectedLecture = lecture.find((lec) => lec._id === lectureId);

  const [lectureTitle, setLectureTitle] = useState(
    selectedLecture?.lectureTitle || ""
  );
  const [content, setContent] = useState(selectedLecture?.content || "");
  const [topImageInfo, setTopImageInfo] = useState(
    selectedLecture?.topImage || null
  );
  const [uploadVideoInfo, setUploadVideoInfo] = useState(null);
  const [isFree, setIsFree] = useState(selectedLecture?.isPreviewFree || false);
  const [mediaProgress, setMediaProgress] = useState(false);
  const [imageProgress, setImageProgress] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [imageUploadProgress, setImageUploadProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [removeLoading, setRemoveLoading] = useState(false);

  // Handle case where lecture is not found
  if (!selectedLecture) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Lecture Not Found</CardTitle>
          <CardDescription>
            The requested lecture could not be found.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const fileChangeHandler = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const formData = new FormData();
      formData.append("file", file);
      setMediaProgress(true);
      try {
        const res = await api.post(`/api/v1/media/upload-video`, formData, {
          onUploadProgress: ({ loaded, total }) => {
            setUploadProgress(Math.round((loaded * 100) / total));
          },
        });
        if (res.data.success) {
          setUploadVideoInfo({
            videoUrl: res.data.data.url,
            publicId: res.data.data.public_id,
          });
          toast.success(res.data.message);
        }
      } catch (error) {
        console.log(error);
        toast.error("Video upload failed");
      } finally {
        setMediaProgress(false);
      }
    }
  };

  const imageChangeHandler = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const formData = new FormData();
      formData.append("file", file);
      setImageProgress(true);
      try {
        const res = await api.post(`/api/v1/media/upload-video`, formData, {
          onUploadProgress: ({ loaded, total }) => {
            setImageUploadProgress(Math.round((loaded * 100) / total));
          },
        });
        if (res.data.success) {
          setTopImageInfo({
            url: res.data.data.url,
            publicId: res.data.data.public_id,
          });
          toast.success("Image uploaded successfully");
        }
      } catch (error) {
        console.log(error);
        toast.error("Image upload failed");
      } finally {
        setImageProgress(false);
      }
    }
  };

  const editLectureHandler = async (e) => {
    e.preventDefault();
    const data = {
      lectureTitle,
      content,
      topImage: topImageInfo,
      videoInfo: uploadVideoInfo,
      isPreviewFree: isFree,
    };
    try {
      setLoading(true);
      const res = await api.post(
        `/api/v1/course/${courseId}/lecture/${lectureId}`,
        data,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      if (res.data.success) {
        dispatch(
          setLecture(
            lecture.map((lec) =>
              lec._id === lectureId ? res.data.lecture : lec
            )
          )
        );
        toast.success(res.data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error("Failed to update lecture");
    } finally {
      setLoading(false);
    }
  };

  const removeLectureHandler = async (e) => {
    e.preventDefault();
    try {
      setRemoveLoading(true);
      const res = await api.delete(`/api/v1/course/lecture/${lectureId}`);
      if (res.data.success) {
        navigate(`${routePrefix}/course/${courseId}/lecture`);
        toast.success(res.data.message);
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error("Failed to delete lecture");
    } finally {
      setRemoveLoading(false);
    }
  };
  return (
    <Card>
      <CardHeader className="flex justify-between">
        <div>
          <CardTitle>Edit Lecture</CardTitle>
          <CardDescription>
            Make changes and click save when done.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button
            disabled={removeLoading}
            variant="destructive"
            onClick={removeLectureHandler}
          >
            {removeLoading ? (
              <>
                <Loader2 className="mr-1 w-4 h-4 animate-spin" />
                Please wait
              </>
            ) : (
              "Remove Lecture"
            )}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div>
          <Label>Title</Label>
          <Input
            type="text"
            placeholder="Ex. Introduction to javascript"
            value={lectureTitle}
            onChange={(e) => setLectureTitle(e.target.value)}
          />
        </div>

        <div className="my-5">
          <Label>Top Image (Optional)</Label>
          <Input
            type="file"
            accept="image/*"
            className="w-fit"
            onChange={imageChangeHandler}
          />
          {topImageInfo?.url && (
            <div className="mt-2">
              <img
                src={topImageInfo.url}
                alt="Top image preview"
                className="w-32 h-32 object-cover rounded-lg"
              />
            </div>
          )}
        </div>

        {imageProgress && (
          <div className="my-4">
            <Progress value={imageUploadProgress} />
            <p>{imageUploadProgress}% uploaded</p>
          </div>
        )}

        <div className="my-5">
          <Label>Content (Markdown)</Label>
          <div className="mt-2" data-color-mode="light">
            <MDEditor
              value={content}
              onChange={(value) => setContent(value || "")}
              preview="edit"
              height={400}
              data-color-mode="light"
            />
          </div>
        </div>

        <div className="my-5">
          <Label>
            Video (Optional - Legacy Support){" "}
            <span className="text-gray-500 text-sm">
              (Videos are now optional, prefer text content)
            </span>
          </Label>
          <Input
            type="file"
            accept="video/*"
            className="w-fit"
            onChange={fileChangeHandler}
          />
        </div>

        <div className="flex items-center space-x-2 my-5">
          <Switch
            checked={isFree}
            onCheckedChange={setIsFree}
            className="bg-gray-800"
          />
          <Label>Is this lecture FREE</Label>
        </div>

        {mediaProgress && (
          <div className="my-4">
            <Progress value={uploadProgress} />
            <p>{uploadProgress}% uploaded</p>
          </div>
        )}
        <div className="mt-4">
          <Button
            disabled={loading}
            onClick={editLectureHandler}
            className="bg-gray-800 hover:bg-gray-800"
          >
            {loading ? (
              <>
                <Loader2 className="mr-1 w-4 h-4 animate-spin" />
                Please wait
              </>
            ) : (
              "Update Lecture"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default LectureTab;
