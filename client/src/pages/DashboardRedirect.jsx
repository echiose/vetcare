import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const DashboardRedirect = () => {
  const { user, getDashboardPath } = useAuth();

  return <Navigate to={getDashboardPath(user.role)} replace />;
};

export default DashboardRedirect;