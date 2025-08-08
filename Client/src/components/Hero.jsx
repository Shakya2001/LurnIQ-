import { Search } from "lucide-react";
import React from "react";
import HeroImg from "../assets/5.jpg";
import BulbIcon from "../assets/bulb.png";
import RulerIcon from "../assets/ruler.png";
import TabIcon from "../assets/tab.png";
import BubIcon from "../assets/bubble.png";
import BanImg from "../assets/banner.png";
import triangularIcon from "../assets/triangular.png";
import pencilIcon from "../assets/pencil.png";

const Hero = () => {
  return (
    <div className="bg-white pt-20 relative overflow-hidden">
      {/* Decorative Icons - hidden or repositioned on mobile */}
<img
  src={BulbIcon}
  alt=""
  className="hidden sm:block absolute top-32 right-1/4 w-20 opacity-20 pointer-events-none"
/>
<img
  src={TabIcon}
  alt=""
  className="hidden sm:block absolute top-44 left-1/2 w-28 opacity-10 pointer-events-none"
/>
<img
  src={BubIcon}
  alt=""
  className="hidden sm:block absolute top-36 left-10 w-24 opacity-40 pointer-events-none"
/>
<img
  src={RulerIcon}
  alt=""
  className="hidden sm:block absolute top-40 left-1/4 w-24 opacity-10 pointer-events-none"
/>
<img
  src={triangularIcon}
  alt=""
  className="hidden sm:block absolute top-[60%] left-1/3 w-24 opacity-10 pointer-events-none"
/>
<img
  src={pencilIcon}
  alt=""
  className="hidden sm:block absolute top-[65%] left-16 w-24 opacity-10 pointer-events-none"
/>


      {/* Main Hero Section */}
      <section className="px-4 sm:px-6 md:px-10 w-full py-8 sm:py-16 bg-white">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-10">
          
          {/* Left Text Content */}
          <div className="w-full md:w-1/2 text-center md:text-left space-y-5 py-8 sm:py-20">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-gray-900">
              The <span className="text-orange-500">Smart</span> Way to Master<br />
              <span className="text-orange-500">Graphic Design</span>
            </h1>

            <p className="text-gray-600 text-base sm:text-lg max-w-xl mx-auto md:mx-0">
              Learn graphic design theories, principles, and tools with AI-powered assistance. Your creative journey starts here!
            </p>

            {/* Search Bar */}
            <div className="mt-6 relative w-full max-w-md mx-auto md:mx-0">
              <input
                type="text"
                placeholder="Search for Modules, Lessons or Topics"
                className="w-full px-5 py-3 rounded-full border border-gray-300 shadow-md focus:outline-none focus:ring-2 focus:ring-purple-400 pr-14 text-gray-700"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-purple-700 hover:bg-purple-800 text-white p-2 rounded-full shadow-md"
              >
                <Search className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Hero Image */}
          <div className="w-full md:w-1/2 flex justify-center">
            <img
              src={HeroImg}
              alt="Hero Illustration"
              className="w-[85%] sm:w-[90%] md:w-full h-auto object-contain"
            />
          </div>
        </div>
      </section>

      {/* Bottom Banner */}
      <div className="w-full px-4 sm:px-6">
        <img
          src={BanImg}
          alt="Banner"
          className="w-full max-w-6xl mx-auto my-10 rounded-2xl shadow-xl border border-gray-300 backdrop-blur-md"
        />
      </div>
    </div>
  );
};

export default Hero;
