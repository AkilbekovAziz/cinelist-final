import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Spinner from "./Spinner";

// Login and Signup pages: a user who is already logged in is sent on
// (to the page they originally wanted, or to the profile).
export default function GuestRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  const from = location.state?.from;
  const to = from ? `${from.pathname}${from.search || ""}` : "/profile";
  return isAuthenticated ? <Navigate to={to} replace /> : <Outlet />;
}
