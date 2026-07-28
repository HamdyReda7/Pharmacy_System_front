import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loadSession } from "../utils/authSession";

export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuth();
  const { token: sessionToken } = loadSession();

  if (!isAuthenticated || !sessionToken) {
    return <Navigate to="/login" replace />;
  }

  if (roles && (!user || !roles.includes(user.role))) {
    // Authenticated but role is not authorized: redirect user based on their role
    if (user?.role === "admin" || user?.role === "manager") {
      return <Navigate to="/dashboard" replace />;
    }
    return <Navigate to="/profile" replace />;
  }

  return children;
}
