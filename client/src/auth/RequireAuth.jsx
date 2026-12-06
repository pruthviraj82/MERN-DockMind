import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './auth-context.js';

export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="center-note">Loading…</p>;

  // Remember where the user wanted to go, so login can send them back
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return <Outlet />;
}