import { createSlice } from "@reduxjs/toolkit";

const courseSlice = createSlice({
  name: "course",
  initialState: {
    course: null,
    courses: [],
    enrolledCourses: [],
  },
  reducers: {
    //actions
    setCourse: (state, action) => {
      state.course = action.payload;
    },
    setCourses: (state, action) => {
      state.courses = action.payload;
    },
    setEnrolledCourses: (state, action) => {
      state.enrolledCourses = action.payload;
    },
    addCourse: (state, action) => {
      state.courses.push(action.payload);
    },
  },
});

export const { setCourse, setCourses, setEnrolledCourses, addCourse } =
  courseSlice.actions;
export default courseSlice.reducer;
