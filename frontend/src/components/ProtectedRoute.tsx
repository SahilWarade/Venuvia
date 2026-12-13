import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: JSX.Element;
  requireAdmin?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: ProtectedRouteProps) {
  const { isAuthenticated, isAdmin, explicitLogout } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={explicitLogout ? undefined : { from: location }}
        replace
      />
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <section className="max-w-lg mx-auto my-16 px-6 py-10 bg-white rounded-2xl border border-slate-200 shadow-sm text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-brand-error">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-brand-navy">
          Administrator Access Required
        </h1>
        <p className="text-sm text-brand-muted">
          You do not have permission to view this administration page.
        </p>
        <Link
          to="/events"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-brand-primary text-white text-sm font-semibold hover:bg-brand-primaryHover transition-colors"
        >
          Back to Explore Events
        </Link>
      </section>
    );
  }

  return children;
}
