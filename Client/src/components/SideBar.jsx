import { ChartColumnBig, FolderPlus, Users, Settings } from "lucide-react";
import { NavLink } from "react-router-dom";

const SideBar = () => {
  return (
    <div className="bg-gray-700 w-80 h-screen hidden md:block sticky top-0">
      <div className="text-center pt-10 px-3 space-y-2">
        <NavLink
          to="/admin/dashboard"
          className={({ isActive }) =>
            `text-2xl text-gray-300 ${isActive ? "bg-gray-950" : "bg-transparent"} flex items-center gap-2 font-bold cursor-pointer p-3 rounded-2xl w-ful`
          }
        >
          <ChartColumnBig />
          <span>Dashboard</span>
        </NavLink>

        <NavLink
          to="/admin/course"
          className={({ isActive }) =>
            `text-2xl text-gray-300 ${isActive ? "bg-gray-950" : "bg-transparent"} flex items-center gap-2 font-bold cursor-pointer p-3 rounded-2xl w-ful`
          }
        >
          <FolderPlus />
          <span>Course</span>
        </NavLink>

        <NavLink
          to="/admin/users"
          className={({ isActive }) =>
            `text-2xl text-gray-300 ${isActive ? "bg-gray-950" : "bg-transparent"} flex items-center gap-2 font-bold cursor-pointer p-3 rounded-2xl w-ful`
          }
        >
          <Users />
          <span>Users</span>
        </NavLink>

        <NavLink
          to="/admin/settings"
          className={({ isActive }) =>
            `text-2xl text-gray-300 ${isActive ? "bg-gray-950" : "bg-transparent"} flex items-center gap-2 font-bold cursor-pointer p-3 rounded-2xl w-ful`
          }
        >
          <Settings />
          <span>Settings</span>
        </NavLink>
      </div>
    </div>
  );
};

export default SideBar;
