import { useState } from "react";
import api from "@/lib/api";
import { toast } from "sonner";

const CreateCourseForm = ({ onClose, onCourseCreated }) => {
  const [formData, setFormData] = useState({
    courseTitle: "",
    subTitle: "",
    description: "",
    category: "",
    courseLevel: "Beginner",
    
    topics: [{ title: "", content: "", image: "" }],
    whatYouWillLearn: [""],
    requirements: "",
    whoThisCourseIsFor: "",
  });
  const [courseThumbnail, setCourseThumbnail] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleTopicChange = (index, field, value) => {
    const updatedTopics = [...formData.topics];
    updatedTopics[index][field] = value;
    setFormData((prev) => ({
      ...prev,
      topics: updatedTopics,
    }));
  };

  const addTopic = () => {
    setFormData((prev) => ({
      ...prev,
      topics: [...prev.topics, { title: "", content: "", image: "" }],
    }));
  };

  const removeTopic = (index) => {
    if (formData.topics.length > 1) {
      const updatedTopics = formData.topics.filter((_, i) => i !== index);
      setFormData((prev) => ({
        ...prev,
        topics: updatedTopics,
      }));
    }
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setCourseThumbnail(file);
    }
  };

  // Handle what you'll learn list
  const handleWhatYouWillLearnChange = (index, value) => {
    const updatedList = [...formData.whatYouWillLearn];
    updatedList[index] = value;
    setFormData((prev) => ({
      ...prev,
      whatYouWillLearn: updatedList,
    }));
  };

  const addWhatYouWillLearnItem = () => {
    setFormData((prev) => ({
      ...prev,
      whatYouWillLearn: [...prev.whatYouWillLearn, ""],
    }));
  };

  const removeWhatYouWillLearnItem = (index) => {
    if (formData.whatYouWillLearn.length > 1) {
      const updatedList = formData.whatYouWillLearn.filter(
        (_, i) => i !== index
      );
      setFormData((prev) => ({
        ...prev,
        whatYouWillLearn: updatedList,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validation for new required fields
      if (!formData.whatYouWillLearn.some((item) => item.trim())) {
        toast.error("Please add at least one 'What You'll Learn' item");
        setIsLoading(false);
        return;
      }

      if (!formData.requirements.trim()) {
        toast.error("Requirements field is required");
        setIsLoading(false);
        return;
      }

      if (!formData.whoThisCourseIsFor.trim()) {
        toast.error("'Who This Module is For' field is required");
        setIsLoading(false);
        return;
      }

      // First create the course
      const courseData = {
        courseTitle: formData.courseTitle,
        category: formData.category,
        subTitle: formData.subTitle,
        description: formData.description,
        courseLevel: formData.courseLevel,
        coursePrice: formData.coursePrice,
        topics: formData.topics,
        whatYouWillLearn: formData.whatYouWillLearn.filter((item) =>
          item.trim()
        ),
        requirements: formData.requirements,
        whoThisCourseIsFor: formData.whoThisCourseIsFor,
      };

      const response = await api.post("/api/v1/course", courseData);

      if (response.data.success) {
        const courseId = response.data.course._id;

        // If there's a thumbnail, upload it
        if (courseThumbnail) {
          const formDataWithFile = new FormData();
          formDataWithFile.append("courseTitle", formData.courseTitle);
          formDataWithFile.append("subTitle", formData.subTitle);
          formDataWithFile.append("description", formData.description);
          formDataWithFile.append("category", formData.category);
          formDataWithFile.append("courseLevel", formData.courseLevel);
          formDataWithFile.append("coursePrice", formData.coursePrice);
          formDataWithFile.append("topics", JSON.stringify(formData.topics));
          formDataWithFile.append(
            "whatYouWillLearn",
            JSON.stringify(
              formData.whatYouWillLearn.filter((item) => item.trim())
            )
          );
          formDataWithFile.append("requirements", formData.requirements);
          formDataWithFile.append(
            "whoThisCourseIsFor",
            formData.whoThisCourseIsFor
          );
          formDataWithFile.append("courseThumbnail", courseThumbnail);

          await api.put(`/api/v1/course/${courseId}`, formDataWithFile, {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          });
        }

        toast.success("Course created successfully!");
        onCourseCreated();
        onClose();
      }
    } catch (error) {
      console.error("Error creating course:", error);
      toast.error(error.response?.data?.message || "Failed to create course");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">
              Create New Course
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Course Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  name="courseTitle"
                  value={formData.courseTitle}
                  onChange={handleInputChange}
                  required
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Category</option>
                  <option value="Programming">Programming</option>
                  <option value="Web Development">Web Development</option>
                  <option value="Data Science">Data Science</option>
                  <option value="Design">Design</option>
                  <option value="Business">Business</option>
                  <option value="Marketing">Marketing</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sub Title
              </label>
              <input
                type="text"
                name="subTitle"
                value={formData.subTitle}
                onChange={handleInputChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                rows="3"
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Course Level
                </label>
                <select
                  name="courseLevel"
                  value={formData.courseLevel}
                  onChange={handleInputChange}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Medium">Medium</option>
                  <option value="Advance">Advance</option>
                </select>
              </div>

              <div>
                
                <input
                  type="number"
                  name="coursePrice"
                  value={formData.coursePrice}
                  onChange={handleInputChange}
                  min="0"
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Course Thumbnail
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* What You'll Learn Section */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  What You&apos;ll Learn *
                </label>
                <button
                  type="button"
                  onClick={addWhatYouWillLearnItem}
                  className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded-md text-sm"
                >
                  Add Item
                </button>
              </div>
              {formData.whatYouWillLearn.map((item, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) =>
                      handleWhatYouWillLearnChange(index, e.target.value)
                    }
                    placeholder="e.g., Build dynamic web applications with React"
                    className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {formData.whatYouWillLearn.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeWhatYouWillLearnItem(index)}
                      className="text-red-500 hover:text-red-700 px-3 py-1 border border-red-300 rounded-md text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Requirements Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Requirements *
              </label>
              <textarea
                name="requirements"
                value={formData.requirements}
                onChange={handleInputChange}
                placeholder="e.g., Basic programming knowledge is helpful but not required"
                rows="3"
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Who This Course is For Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Who This Module is For *
              </label>
              <textarea
                name="whoThisCourseIsFor"
                value={formData.whoThisCourseIsFor}
                onChange={handleInputChange}
                placeholder="e.g., Beginners, aspiring developers, and professionals looking to upgrade skills"
                rows="3"
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Topics Section */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">
                  Course Topics
                </h3>
                <button
                  type="button"
                  onClick={addTopic}
                  className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-md text-sm"
                >
                  Add Topic
                </button>
              </div>

              {formData.topics.map((topic, index) => (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg p-4 mb-4"
                >
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-medium text-gray-700">
                      Topic {index + 1}
                    </h4>
                    {formData.topics.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTopic(index)}
                        className="text-red-500 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Topic Title *
                      </label>
                      <input
                        type="text"
                        value={topic.title}
                        onChange={(e) =>
                          handleTopicChange(index, "title", e.target.value)
                        }
                        required
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Topic Content *
                      </label>
                      <textarea
                        value={topic.content}
                        onChange={(e) =>
                          handleTopicChange(index, "content", e.target.value)
                        }
                        required
                        rows="4"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Topic Image URL
                      </label>
                      <input
                        type="url"
                        value={topic.image}
                        onChange={(e) =>
                          handleTopicChange(index, "image", e.target.value)
                        }
                        placeholder="https://example.com/image.jpg"
                        className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-4 pt-6 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-md disabled:opacity-50"
              >
                {isLoading ? "Creating..." : "Create Course"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateCourseForm;
