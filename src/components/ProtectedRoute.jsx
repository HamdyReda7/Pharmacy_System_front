import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loadSession } from "../utils/authSession";
import { getRoleRedirectPath, normalizeRole } from "../utils/roleRedirect";

export default function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, isAuthLoading, user } = useAuth();
  const { token: sessionToken } = loadSession();

  if (!isAuthenticated || !sessionToken) {
    return <Navigate to="/login" replace />;
  }

  // Prevent flashing an unauthorized or wrong dashboard while user/role is being resolved
  if (isAuthLoading || (roles && !user?.role)) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-secondary, #64748b)",
          fontWeight: 600,
        }}
        aria-busy="true"
      >
        ...
      </div>
    );
  }

  const currentRole = normalizeRole(user?.role);

  if (roles) {
    const allowedRoles = roles.map((r) => normalizeRole(r));
    if (!allowedRoles.includes(currentRole)) {
      return <Navigate to={getRoleRedirectPath(currentRole)} replace />;
    }
  }

  return children;
}
