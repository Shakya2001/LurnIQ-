import { Link } from "react-router-dom";
import { Home, BookOpen, LayoutDashboard, LogOut, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import LogoIcon from "../assets/logo.png";

const MobileMenu = ({ user, logoutHandler, close }) => {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 300, opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed top-4 right-4 w-[230px] bg-white shadow-2xl rounded-2xl z-50 border border-gray-200 p-4"
      >
        <div className="flex justify-between items-center mb-4">
          <img src={LogoIcon} className="h-8" alt="logo" />
          <button
            onClick={close}
            className="text-2xl font-bold text-gray-600 hover:text-gray-800"
          >
            ×
          </button>
        </div>

        <ul className="flex flex-col space-y-3 font-semibold text-[#2d739f] text-[15px]">
          <Link
            to="/"
            onClick={close}
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-100 transition-all duration-200"
          >
            <Home className="w-5 h-5" /> Home
          </Link>

          <Link
            to="/courses"
            onClick={close}
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-100 transition-all duration-200"
          >
            <BookOpen className="w-5 h-5" /> Modules
          </Link>

          {user && (
            <Link
              to={`/${user.role}/dashboard`}
              onClick={close}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-100 transition-all duration-200"
            >
              <LayoutDashboard className="w-5 h-5" /> Dashboard
            </Link>
          )}

          <Link
            to="/profile"
            onClick={close}
            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-blue-100 transition-all duration-200"
          >
            <User className="w-5 h-5" /> Profile
          </Link>

          <li
            onClick={() => {
              logoutHandler();
              close();
            }}
            className="flex items-center gap-2 text-red-600 cursor-pointer px-3 py-2 rounded-lg hover:bg-red-100 transition-all duration-200"
          >
            <LogOut className="w-5 h-5" /> Logout
          </li>
        </ul>
      </motion.div>
    </AnimatePresence>
  );
};

export default MobileMenu;
