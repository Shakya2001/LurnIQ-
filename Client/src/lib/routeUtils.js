import { useSelector } from "react-redux";

export const useRoutePrefix = () => {
  const { user } = useSelector((state) => state.auth);

  if (user?.role === "admin") {
    return "/admin";
  } else if (user?.role === "instructor") {
    return "/instructor";
  }

  return "/admin"; // default fallback
};
