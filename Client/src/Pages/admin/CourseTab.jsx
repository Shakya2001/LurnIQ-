import RichTextEditor from "@/components/RichTextEditor";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setCourse } from "@/redux/courseSlice";
import api from "@/lib/api";
import { useRoutePrefix } from "@/lib/routeUtils";
import { Loader2 } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

const CourseTab = () => {
  const params = useParams();
  const id = params.courseId;
  const navigate = useNavigate();
  const routePrefix = useRoutePrefix();
  const dispatch = useDispatch();
  const { course } = useSelector((store) => store.course);
  const selectCourse = course.find((course) => course._id === id);

  const [selectedCourse, setSelectedCourse] = useState(selectCourse);
  const [loading, setLoading] = useState(false);
  const [publish, setPublish] = useState(false);

  const getCourseById = useCallback(async () => {
    try {
      const res = await api.get(`/api/v1/course/${id}`);
      if (res.data.success) {
        setSelectedCourse(res.data.course);
      }
    } catch (error) {
      console.log(error);
    }
  }, [id]);

  useEffect(() => {
    getCourseById();
  }, [getCourseById]);

  // Update input state when selectedCourse changes
  useEffect(() => {
    if (selectedCourse) {
      setInput({
        courseTitle: selectedCourse.courseTitle || "",
        subTitle: selectedCourse.subTitle || "",
        description: selectedCourse.description || "",
        category: selectedCourse.category || "",
        courseLevel: selectedCourse.courseLevel || "",
        coursePrice: selectedCourse.coursePrice || "",
        whatYouWillLearn: selectedCourse.whatYouWillLearn || [""],
        requirements: selectedCourse.requirements || "",
        whoThisCourseIsFor: selectedCourse.whoThisCourseIsFor || "",
        file: "",
      });
      setPreviewThumbnail(selectedCourse.courseThumbnail);
    }
  }, [selectedCourse]);

  const [input, setInput] = useState({
    courseTitle: selectedCourse?.courseTitle || "",
    subTitle: selectedCourse?.subTitle || "",
    description: selectedCourse?.description || "",
    category: selectedCourse?.category || "",
    courseLevel: selectedCourse?.courseLevel || "",
    coursePrice: selectedCourse?.coursePrice || "",
    whatYouWillLearn: selectedCourse?.whatYouWillLearn || [""],
    requirements: selectedCourse?.requirements || "",
    whoThisCourseIsFor: selectedCourse?.whoThisCourseIsFor || "",
    file: "",
  });
  const [previewThumbnail, setPreviewThumbnail] = useState(
    selectedCourse?.courseThumbnail
  );

  const changeEventHandler = (e) => {
    const { name, value } = e.target;
    setInput({ ...input, [name]: value });
  };

  const selectCategory = (value) => {
    setInput({ ...input, category: value });
  };

  const selectCourseLevel = (value) => {
    setInput({ ...input, courseLevel: value });
  };

  // Handle what you'll learn list
  const handleWhatYouWillLearnChange = (index, value) => {
    const updatedList = [...input.whatYouWillLearn];
    updatedList[index] = value;
    setInput({ ...input, whatYouWillLearn: updatedList });
  };

  const addWhatYouWillLearnItem = () => {
    setInput({ ...input, whatYouWillLearn: [...input.whatYouWillLearn, ""] });
  };

  const removeWhatYouWillLearnItem = (index) => {
    if (input.whatYouWillLearn.length > 1) {
      const updatedList = input.whatYouWillLearn.filter((_, i) => i !== index);
      setInput({ ...input, whatYouWillLearn: updatedList });
    }
  };

  //get file
  const selectThumbnail = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setInput({ ...input, courseThumbnail: file });
      const fileReader = new FileReader();
      fileReader.onloadend = () => setPreviewThumbnail(fileReader.result);
      fileReader.readAsDataURL(file);
    }
  };

  const updateCourseHandler = async () => {
    // Basic validation
    if (!input.courseTitle?.trim()) {
      toast.error("Course title is required");
      return;
    }

    if (!input.category?.trim()) {
      toast.error("Please select a category");
      return;
    }

    // Validate new required fields
    if (!input.whatYouWillLearn?.some((item) => item.trim())) {
      toast.error("Please add at least one 'What You'll Learn' item");
      return;
    }

    if (!input.requirements?.trim()) {
      toast.error("Requirements field is required");
      return;
    }

    if (!input.whoThisCourseIsFor?.trim()) {
      toast.error("'Who This Course is For' field is required");
      return;
    }

    const formData = new FormData();
    formData.append("courseTitle", input.courseTitle.trim());
    formData.append("subTitle", input.subTitle?.trim() || "");
    formData.append("description", input.description?.trim() || "");
    formData.append("category", input.category);
    formData.append(
      "whatYouWillLearn",
      JSON.stringify(input.whatYouWillLearn.filter((item) => item.trim()))
    );
    formData.append("requirements", input.requirements.trim());
    formData.append("whoThisCourseIsFor", input.whoThisCourseIsFor.trim());

    // Only append courseLevel if it's a valid enum value
    if (
      input.courseLevel &&
      ["Beginner", "Medium", "Advance"].includes(input.courseLevel)
    ) {
      formData.append("courseLevel", input.courseLevel);
    }

    // Only append coursePrice if it's a valid value
    if (
      input.coursePrice !== undefined &&
      input.coursePrice !== null &&
      input.coursePrice !== "" &&
      input.coursePrice !== "undefined" &&
      !isNaN(input.coursePrice)
    ) {
      formData.append("coursePrice", input.coursePrice);
    }

    if (input.courseThumbnail) {
      formData.append("file", input.courseThumbnail);
    }

    try {
      setLoading(true);
      const res = await api.put(`/api/v1/course/${id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      if (res.data.success) {
        navigate(`lecture`);
        toast.success(res.data.message);
        // Update the course in the Redux store
        const updatedCourses = course.map((c) =>
          c._id === id ? res.data.course : c
        );
        dispatch(setCourse(updatedCourses));
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || "Failed to update course");
    } finally {
      setLoading(false);
    }
  };

  const togglePublishUnpublish = async (action) => {
    try {
      const res = await api.patch(`/api/v1/course/${id}?publish=${action}`);
      if (res.data.success) {
        setPublish(!publish);
        toast.success(res.data.message);
        // Update the selectedCourse state
        setSelectedCourse((prev) => ({
          ...prev,
          isPublished: !prev.isPublished,
        }));
      }
    } catch (error) {
      console.log(error);
      toast.error(
        error.response?.data?.message || "Failed to update course status"
      );
    }
  };

  const removeCourseHandler = async () => {
    if (!selectedCourse) {
      toast.error("No course selected");
      return;
    }

    // Show confirmation dialog
    const confirmed = window.confirm(
      `Are you sure you want to delete "${selectedCourse.courseTitle}"? This action cannot be undone and will remove all lectures and student enrollments.`
    );

    if (!confirmed) {
      return;
    }

    try {
      setLoading(true);
      const res = await api.delete(`/api/v1/course/${id}`);
      if (res.data.success) {
        toast.success(res.data.message || "Course deleted successfully");
        
        // Update the course in the Redux store by removing it
        const updatedCourses = course.filter((c) => c._id !== id);
        dispatch(setCourse(updatedCourses));
        
        // Navigate back to course list
        navigate(`${routePrefix}/course`);
      }
    } catch (error) {
      console.log(error);
      const errorMessage = error.response?.data?.message || "Failed to delete course";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };
  return (
    <Card>
      <CardHeader className="flex md:flex-row justify-between">
        <div>
          <CardTitle>Basic Course Information</CardTitle>
          <CardDescription>
            Make changes to your courses here. Click save when you&apos;re done.
          </CardDescription>
        </div>
        <div className="space-x-2">
          <Button
            onClick={() =>
              togglePublishUnpublish(
                selectedCourse?.isPublished ? "false" : "true"
              )
            }
            className="bg-gray-800 hover:bg-gray-800"
            disabled={!selectedCourse}
          >
            {selectedCourse?.isPublished ? "UnPublish" : "Publish"}
          </Button>
          <Button 
            variant="destructive" 
            disabled={!selectedCourse || loading}
            onClick={removeCourseHandler}
          >
            {loading ? "Removing..." : "Remove Course"}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 mt-5">
          <div>
            <Label>Title</Label>
            <Input
              value={input.courseTitle}
              onChange={changeEventHandler}
              type="text"
              name="courseTitle"
              placeholder="Ex. Fullstack developer"
            />
          </div>
          <div>
            <Label>Subtitle</Label>
            <Input
              value={input.subTitle}
              onChange={changeEventHandler}
              type="text"
              name="subTitle"
              placeholder="Ex. Become a Fullstack dveloper from zero to hero in 2 months"
            />
          </div>
          <div>
            <Label>Description</Label>
            <RichTextEditor input={input} setInput={setInput} />
          </div>
          <div className="flex md:flex-row flex-wrap gap-1 items-center md:gap-5">
            <div>
              <Label>Category</Label>
              <Select value={input.category} onValueChange={selectCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Category</SelectLabel>
                    <SelectItem value="Next Js">Next Js</SelectItem>
                    <SelectItem value="Data Science">Data Science</SelectItem>
                    <SelectItem value="Frontend Development">
                      Frontend Development
                    </SelectItem>
                    <SelectItem value="Backend Development">
                      Backend Development
                    </SelectItem>
                    <SelectItem value="MernStack Development">
                      MernStack Development
                    </SelectItem>
                    <SelectItem value="Javascript">Javascript</SelectItem>
                    <SelectItem value="Python">Python</SelectItem>
                    <SelectItem value="Docker">Docker</SelectItem>
                    <SelectItem value="MongoDB">MongoDB</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Course Level</Label>
              <Select
                value={input.courseLevel}
                onValueChange={selectCourseLevel}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select a course level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Course Level</SelectLabel>
                    <SelectItem value="Beginner">Beginner</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="Advance">Advance</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Price in (LKR)</Label>
              <Input
                type="number"
                name="coursePrice"
                value={input.coursePrice}
                onChange={changeEventHandler}
                placeholder="199"
                className="w-fit"
              />
            </div>
          </div>
          <div>
            <Label>Course Thumbnail</Label>
            <Input
              type="file"
              id="file"
              onChange={selectThumbnail}
              placeholder="199"
              accept="image/*"
              className="w-fit"
            />
            {previewThumbnail && (
              <img
                src={previewThumbnail}
                alt="Thumbnail"
                className="w-64 my-2"
              />
            )}
          </div>

          {/* What You'll Learn Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>What You&apos;ll Learn *</Label>
              <Button
                type="button"
                onClick={addWhatYouWillLearnItem}
                variant="outline"
                size="sm"
              >
                Add Item
              </Button>
            </div>
            {input.whatYouWillLearn.map((item, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <Input
                  value={item}
                  onChange={(e) =>
                    handleWhatYouWillLearnChange(index, e.target.value)
                  }
                  placeholder="e.g., Build dynamic web applications with React"
                  className="flex-1"
                />
                {input.whatYouWillLearn.length > 1 && (
                  <Button
                    type="button"
                    onClick={() => removeWhatYouWillLearnItem(index)}
                    variant="outline"
                    size="sm"
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
          </div>

          {/* Requirements Section */}
          <div>
            <Label>Requirements *</Label>
            <textarea
              name="requirements"
              value={input.requirements}
              onChange={changeEventHandler}
              placeholder="e.g., Basic programming knowledge is helpful but not required"
              className="w-full p-2 border border-gray-300 rounded-md min-h-[100px] resize-vertical"
            />
          </div>

          {/* Who This Course is For Section */}
          <div>
            <Label>Who This Course is For *</Label>
            <textarea
              name="whoThisCourseIsFor"
              value={input.whoThisCourseIsFor}
              onChange={changeEventHandler}
              placeholder="e.g., Beginners, aspiring developers, and professionals looking to upgrade skills"
              className="w-full p-2 border border-gray-300 rounded-md min-h-[100px] resize-vertical"
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => navigate(`${routePrefix}/course`)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              className="bg-gray-800 hover:bg-gray-800"
              disabled={loading}
              onClick={updateCourseHandler}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                  Please wait
                </>
              ) : (
                "Save"
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CourseTab;
