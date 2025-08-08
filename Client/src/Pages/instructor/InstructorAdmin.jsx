import InstructorSideBar from "@/components/InstructorSideBar";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { Outlet } from "react-router-dom";

const InstructorAdmin = () => {
  const { user } = useSelector((state) => state.auth);

  // Check if user is an instructor
  if (!user || user.role !== "instructor") {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="bg-gray-200 flex pt-16">
      <InstructorSideBar />
      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  );
};

export default InstructorAdmin;
