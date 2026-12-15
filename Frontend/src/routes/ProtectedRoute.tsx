import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/context/authContext";

export default function ProtectedRoute() {
  const { isAuthenticated, loading, sessionVersion } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  return isAuthenticated ? (
    <Outlet key={sessionVersion} />
  ) : (
    <Navigate to="/login" replace />
  );
}
