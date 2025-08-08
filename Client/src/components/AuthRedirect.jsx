import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import PropTypes from "prop-types";

const AuthRedirect = ({ children }) => {
  const { user } = useSelector((state) => state.auth);

  // If user is already logged in, redirect to appropriate dashboard
  if (user) {
    let redirectPath = "/";
    switch (user.role) {
      case "admin":
        redirectPath = "/admin/dashboard";
        break;
      case "instructor":
        redirectPath = "/instructor/dashboard";
        break;
      case "student":
        redirectPath = "/student/dashboard";
        break;
      default:
        redirectPath = "/";
    }
    return <Navigate to={redirectPath} replace />;
  }

  return children;
};

AuthRedirect.propTypes = {
  children: PropTypes.node.isRequired,
};

export default AuthRedirect;
