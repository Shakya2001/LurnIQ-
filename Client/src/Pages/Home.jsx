import Hero from "@/components/Hero";
import React, { useEffect } from "react";
import CourseCard from "@/components/CourseCard";
import { useSelector, useDispatch } from "react-redux";
import { setCourses } from "@/redux/courseSlice";
import api from "@/lib/api";

const Home = () => {
  const { courses } = useSelector((store) => store.course);
  const dispatch = useDispatch();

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
    <div className="w-full">
      {/* Hero Section */}
      <Hero />

      {/* Courses Section */}
      <section className="py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-800 mb-4">
            Our Courses
          </h1>
          <p className="text-center text-gray-600 mb-10 sm:mb-12 max-w-2xl mx-auto text-sm sm:text-base">
            Explore our curated courses to boost your skills and career. Whether
            you're a beginner or an expert, we have something for everyone.
          </p>

          {/* Course Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses?.slice(0, 6).map((course, index) => (
              <CourseCard key={index} course={course} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
