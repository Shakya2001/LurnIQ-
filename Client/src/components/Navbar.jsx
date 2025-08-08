import { useState } from "react";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import api from "@/lib/api";
import { setUser } from "@/redux/authSlice";
import { toast } from "sonner";
import { getDefaultImage } from "@/lib/defaultImages";
import LogoIcon from "../assets/logo.png";
import {
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
  Home,
  BookOpen,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import MobileMenu from "./MobileMenu";

const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((store) => store.auth);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const logoutHandler = async () => {
    try {
      const res = await api.get("/api/v1/user/logout");
      if (res.data.success) {
        navigate("/");
        dispatch(setUser(null));
        toast.success(res.data.message);
        setMobileMenuOpen(false);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || "Logout failed");
    }
  };

  return (
    <div className="bg-gradient-to-tr from-slate-300 via-zinc-50 to-slate-300 z-50 fixed top-4 left-1/2 transform -translate-x-1/2 w-[95%] max-w-6xl px-4 py-2 rounded-2xl shadow-xl border border-gray-300 backdrop-blur-md bg-opacity-80">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        {/* Logo */}
        <Link to="/">
          <img src={LogoIcon} alt="LurniQ Logo" className="h-12 object-contain ml-4" />
        </Link>

        {/* Desktop Menu */}
        <nav className="hidden md:block">
          <ul className="flex gap-8 text-xl items-center font-semibold text-black">
            <Link to="/">
              <li className="cursor-pointer flex items-center px-3 py-1.5 rounded-lg bg-white text-[#2d739f] border border-[#2d739f] hover:bg-[#2d739f] hover:text-white transition-all duration-300 shadow-md text-sm">
                <Home className="w-5 h-5 mr-2" />
                Home
              </li>
            </Link>
            <Link to="/courses">
              <li className="cursor-pointer flex items-center px-3 py-1.5 rounded-lg bg-white text-[#2d739f] border border-[#2d739f] hover:bg-[#2d739f] hover:text-white transition-all duration-300 shadow-md text-sm">
                <BookOpen className="w-5 h-5 mr-2" />
                Modules
              </li>
            </Link>
            {!user ? (
              <div className="flex gap-3">
                <Link to="/login">
                  <Button className="flex items-center gap-2 bg-white text-blue-600 border border-blue-600 hover:bg-blue-600 hover:text-white transition-all duration-300 px-3 py-2 rounded-lg shadow-md">
                    <LogIn className="w-5 h-5" />
                    Login
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button className="flex items-center gap-2 bg-white text-gray-700 border border-gray-700 hover:bg-gray-700 hover:text-white transition-all duration-300 px-3 py-2 rounded-lg shadow-md">
                    <UserPlus className="w-5 h-5" />
                    Signup
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-7">
                {user.role === "student" && (
                  <Link to="/student/dashboard">
                    <li className="cursor-pointer flex items-center px-3 py-1.5 rounded-lg bg-white text-[#2d739f] border border-[#2d739f] hover:bg-[#2d739f] hover:text-white transition-all duration-300 shadow-md text-sm">
                      <LayoutDashboard className="w-5 h-5 mr-2" />
                      Dashboard
                    </li>
                  </Link>
                )}
                {user.role === "instructor" && (
                  <Link to="/instructor/dashboard">
                    <li className="cursor-pointer flex items-center px-3 py-1.5 rounded-lg bg-white text-[#2d739f] border border-[#2d739f] hover:bg-[#2d739f] hover:text-white transition-all duration-300 shadow-md text-sm">
                      <LayoutDashboard className="w-5 h-5 mr-2" />
                      Dashboard
                    </li>
                  </Link>
                )}
                {user.role === "admin" && (
                  <>
                    <Link to="/admin/dashboard">
                      <li className="cursor-pointer flex items-center px-3 py-1.5 rounded-lg bg-white text-[#2d739f] border border-[#2d739f] hover:bg-[#2d739f] hover:text-white transition-all duration-300 shadow-md text-sm">
                        <LayoutDashboard className="w-5 h-5 mr-2" />
                        Dashboard
                      </li>
                    </Link>
                    <Link to="/admin/dashboard">
                      <li className="cursor-pointer flex items-center px-3 py-1.5 rounded-lg bg-white text-[#2d739f] border border-[#2d739f] hover:bg-[#2d739f] hover:text-white transition-all duration-300 shadow-md text-sm">
                        <Settings className="w-5 h-5 mr-2" />
                        Admin Panel
                      </li>
                    </Link>
                  </>
                )}
                <Link to="/profile">
                  <Avatar>
                    <AvatarImage
                      src={user.photoUrl || getDefaultImage("profile", user.role)}
                      alt="Profile"
                      className="w-10 h-10"
                    />
                    <AvatarFallback>{user.name?.charAt(0) || "U"}</AvatarFallback>
                  </Avatar>
                </Link>
                <Button
                  onClick={logoutHandler}
                  className="flex items-center gap-2 bg-white text-red-600 border border-red-600 hover:bg-red-600 hover:text-white transition-all duration-300 px-2 py-2 rounded-lg shadow-md"
                >
                  <LogOut className="w-5 h-5" />
                  Logout
                </Button>
              </div>
            )}
          </ul>
        </nav>

        {/* Mobile Hamburger */}
        <div className="md:hidden flex items-center">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-black focus:outline-none"
          >
            {mobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Dropdown */}
      {mobileMenuOpen && (
        <MobileMenu
          user={user}
          logoutHandler={logoutHandler}
          close={() => setMobileMenuOpen(false)}
        />
      )}
    </div>
  );
};

export default Navbar;
