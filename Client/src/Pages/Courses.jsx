import CourseCard from "@/components/CourseCard";
import { setCourses } from "@/redux/courseSlice";
import api from "@/lib/api";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

const Courses = () => {
  const dispatch = useDispatch();
  const { courses } = useSelector((store) => store.course);

  useEffect(() => {
    const getAllPublishedCourse = async () => {
      try {
        const res = await api.get("/api/v1/course/published-courses");
        if (res.data.success) {
          dispatch(setCourses(res.data.courses));
        }
      } catch (error) {
        console.log(error);
      }
    };
    getAllPublishedCourse();
  }, [dispatch]);

  return (
    <div className="bg-gray-100 pt-14">
      <div className="min-h-screen max-w-7xl mx-auto py-10">
        <div className="px-4">
          <h1 className="text-4xl font-bold text-center text-gray-800 mb-4">
            Our Courses
          </h1>
          <p className="text-center text-gray-600 mb-12">
            Explore our curated courses to boost your skills and career. Whether
            you&apos;re a beginner or an expert, we have something for everyone.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses && courses.length > 0 ? (
              courses.map((course) => {
                return <CourseCard key={course._id} course={course} />;
              })
            ) : (
              <div className="col-span-full text-center py-8">
                <p className="text-gray-600">
                  No courses available at the moment.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Courses;
