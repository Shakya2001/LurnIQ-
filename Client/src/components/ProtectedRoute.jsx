import { useSelector } from "react-redux";
import { Navigate, useLocation } from "react-router-dom";
import PropTypes from "prop-types";

const ProtectedRoute = ({
  children,
  adminOnly = false,
  instructorOnly = false,
  studentOnly = false,
}) => {
  const { user } = useSelector((state) => state.auth);
  const location = useLocation();

  // If user is not logged in, redirect to login with return URL
  if (!user) {
    return (
      <Navigate
        to={`/login?returnTo=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  // If admin access is required and user is not an admin, redirect to home
  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  // If instructor access is required and user is not an instructor, redirect to home
  if (instructorOnly && user.role !== "instructor") {
    return <Navigate to="/" replace />;
  }

  // If student access is required and user is not a student, redirect to home
  if (studentOnly && user.role !== "student") {
    return <Navigate to="/" replace />;
  }

  return children;
};

ProtectedRoute.propTypes = {
  children: PropTypes.node.isRequired,
  adminOnly: PropTypes.bool,
  instructorOnly: PropTypes.bool,
  studentOnly: PropTypes.bool,
};

export default ProtectedRoute;
