import Navbar from "./components/Navbar";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Home from "./Pages/Home";
import Courses from "./Pages/Courses";
import Login from "./Pages/auth/Login";
import Signup from "./Pages/auth/Signup";
import Footer from "./components/Footer";
import Profile from "./Pages/Profile";
import Admin from "./Pages/admin/Admin";
import InstructorAdmin from "./Pages/instructor/InstructorAdmin";
import Dashboard from "./Pages/admin/Dashboard";
import Course from "./Pages/admin/Course";
import CreateCourse from "./Pages/admin/CreateCourse";
import UpdateCourse from "./Pages/admin/UpdateCourse";
import CreateLecture from "./Pages/admin/CreateLecture";
import EditLecture from "./Pages/admin/EditLecture";
import CourseDetails from "./Pages/CourseDetails";
import LectureViewer from "./Pages/LectureViewer";
import ProtectedRoute from "./components/ProtectedRoute";
import AuthRedirect from "./components/AuthRedirect";
import NotFound from "./Pages/NotFound";
import AdminUsers from "./Pages/admin/AdminUsers";
import AdminSettings from "./Pages/admin/AdminSettings";
import StudentDashboard from "./Pages/student/StudentDashboard";
import LearningGoals from "./Pages/student/LearningGoals";

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <>
        <Navbar />
        <Home />
      </>
    ),
  },
  {
    path: "/courses",
    element: (
      <>
        <Navbar />
        <Courses />
      </>
    ),
  },
  {
    path: "/login",
    element: (
      <>
        <Navbar />
        <AuthRedirect>
          <Login />
        </AuthRedirect>
      </>
    ),
  },
  {
    path: "/signup",
    element: (
      <>
        <Navbar />
        <AuthRedirect>
          <Signup />
        </AuthRedirect>
      </>
    ),
  },
  {
    path: "/profile",
    element: (
      <>
        <Navbar />
        <ProtectedRoute>
          <Profile />
        </ProtectedRoute>
      </>
    ),
  },
  {
    path: "/courses/:courseId",
    element: (
      <>
        <Navbar />
        <ProtectedRoute>
          <CourseDetails />
        </ProtectedRoute>
      </>
    ),
  },
  {
    path: "/courses/:courseId/lecture/:lectureId",
    element: (
      <>
        <Navbar />
        <ProtectedRoute>
          <LectureViewer />
        </ProtectedRoute>
      </>
    ),
  },
  {
    path: "/student/dashboard",
    element: (
      <>
        <Navbar />
        <ProtectedRoute studentOnly={true}>
          <StudentDashboard />
        </ProtectedRoute>
      </>
    ),
  },
  {
    path: "/student-dashboard",
    element: (
      <>
        <Navbar />
        <ProtectedRoute studentOnly={true}>
          <StudentDashboard />
        </ProtectedRoute>
      </>
    ),
  },
  {
    path: "/learning-goals",
    element: (
      <>
        <Navbar />
        <ProtectedRoute studentOnly={true}>
          <LearningGoals />
        </ProtectedRoute>
      </>
    ),
  },
  {
    path: "/instructor",
    element: (
      <>
        <Navbar />
        <ProtectedRoute instructorOnly={true}>
          <InstructorAdmin />
        </ProtectedRoute>
      </>
    ),
    children: [
      {
        path: "dashboard",
        element: <Dashboard />,
      },
      {
        path: "course",
        element: <Course />,
      },
      {
        path: "course/create",
        element: <CreateCourse />,
      },
      {
        path: "course/:courseId",
        element: <UpdateCourse />,
      },
      {
        path: "course/:courseId/lecture",
        element: <CreateLecture />,
      },
      {
        path: "course/:courseId/lecture/:lectureId",
        element: <EditLecture />,
      },
    ],
  },
  {
    path: "/admin",
    element: (
      <>
        <Navbar />
        <ProtectedRoute adminOnly={true}>
          <Admin />
        </ProtectedRoute>
      </>
    ),
    children: [
      {
        path: "dashboard",
        element: <Dashboard />,
      },
      {
        path: "course",
        element: <Course />,
      },
      {
        path: "course/create",
        element: <CreateCourse />,
      },
      {
        path: "course/:courseId",
        element: <UpdateCourse />,
      },
      {
        path: "course/:courseId/lecture",
        element: <CreateLecture />,
      },
      {
        path: "course/:courseId/lecture/:lectureId",
        element: <EditLecture />,
      },
      {
        path: "users",
        element: (
          <ProtectedRoute adminOnly>
            <AdminUsers />
          </ProtectedRoute>
        ),
      },
      {
        path: "settings",
        element: (
          <ProtectedRoute adminOnly>
            <AdminSettings />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: "*",
    element: (
      <>
        <Navbar />
        <NotFound />
      </>
    ),
  },
]);

const App = () => {
  return (
    <>
      <RouterProvider router={router} />
      <Footer />
    </>
  );
};

export default App;
