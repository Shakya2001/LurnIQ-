import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setUser } from "@/redux/authSlice";
import api from "@/lib/api";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo") || "/";

  const [input, setInput] = useState({
    email: "",
    password: "",
  });
  const handleChange = (e) => {
    const { name, value } = e.target;
    setInput((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log(input);
    try {
      const response = await api.post("/api/v1/user/login", input);
      if (response.data.success) {
        const user = response.data.user;
        dispatch(setUser(user));

        // Redirect based on user role if no returnTo is specified
        if (returnTo === "/") {
          switch (user.role) {
            case "admin":
              navigate("/admin/dashboard");
              break;
            case "instructor":
              navigate("/instructor/dashboard");
              break;
            case "student":
              navigate("/student/dashboard");
              break;
            default:
              navigate("/");
          }
        } else {
          navigate(returnTo);
        }

        toast.success(response.data.message);
      } else {
        toast.error("something went wrong");
      }
    } catch (error) {
      console.log(error);
      toast.error("Login failed. Please try again.");
    }
  };
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="bg-white shadow-lg rounded-lg p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold text-center text-gray-800 mb-4">
          Welcome Back
        </h1>
        <p className="text-center text-gray-600 mb-8">
          Please Login in to your Account
        </p>

        <div className="mb-4">
          <Label>Email Address</Label>
          <Input
            placeholder="Enter Your Email"
            type="email"
            name="email"
            value={input.email}
            onChange={handleChange}
          />
        </div>
        <div className="mb-4">
          <Label>Password</Label>
          <Input
            placeholder="Enter Your Password"
            type="password"
            name="password"
            value={input.password}
            onChange={handleChange}
          />
        </div>

        <Button
          onClick={handleSubmit}
          className="w-full bg-blue-500 hover:bg-blue-600"
        >
          Login
        </Button>
        {/* divider */}
        <div className="flex items-center my-6">
          <hr className="flex-grow border-gray-300" />
          <span className="mx-3 text-gray-500">OR</span>
          <hr className="flex-grow border-gray-300" />
        </div>
        <p className="text-center mt-4">
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="text-blue-500 hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
