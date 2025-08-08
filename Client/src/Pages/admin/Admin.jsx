import SideBar from "@/components/SideBar";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { Outlet } from "react-router-dom";

const Admin = () => {
  const { user } = useSelector((state) => state.auth);

  // Check if user is an admin or instructor
  if (!user || (user.role !== "admin" && user.role !== "instructor")) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="bg-gray-200 flex pt-16">
      <SideBar />
      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  );
};

export default Admin;
