import {
  CalendarSearch,
  LayoutDashboard,
  LogOut,
  Menu,
  Ticket,
  UserCircle2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { VenuviaLogo } from './VenuviaLogo';

export function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    setMobileOpen(false);
    navigate('/login', { replace: true });
    logout();
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
      isActive
        ? 'bg-brand-sage text-brand-primary font-semibold'
        : 'text-brand-navy hover:bg-stone-100'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-brand-surface/95 backdrop-blur border-b border-brand-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-brand-navy hover:opacity-90 shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <VenuviaLogo className="w-9 h-9 shrink-0" />
            <div className="leading-tight whitespace-nowrap">
              <span className="text-lg font-extrabold tracking-tight block">
                Venuvia
              </span>
              <span className="text-[11px] text-brand-muted hidden sm:block">
                Where Experiences Begin
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1"
          >
            <NavLink to="/events" className={navLinkClass}>
              <CalendarSearch className="w-4 h-4" />
              Explore Events
            </NavLink>

            {isAuthenticated && (
              <NavLink to="/bookings" className={navLinkClass}>
                <Ticket className="w-4 h-4" />
                My Bookings
              </NavLink>
            )}

            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <LayoutDashboard className="w-4 h-4" />
                Admin Dashboard
              </NavLink>
            )}
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 border border-brand-border text-sm text-brand-navy">
                  <UserCircle2 className="w-4 h-4 text-brand-primary" />
                  <span className="font-medium max-w-[140px] truncate">
                    {user.name}
                  </span>
                  {isAdmin && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                      Admin
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-brand-border bg-white text-sm font-medium text-brand-navy hover:bg-stone-100 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-brand-navy hover:bg-stone-100 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-lg bg-brand-primary text-white text-sm font-semibold hover:bg-brand-primaryHover transition-colors shadow-sm"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg text-brand-navy hover:bg-slate-100"
          >
            {mobileOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200 space-y-2">
            <Link
              to="/events"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-lg text-sm font-medium text-brand-navy hover:bg-slate-100"
            >
              Explore Events
            </Link>

            {isAuthenticated && (
              <Link
                to="/bookings"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-brand-navy hover:bg-slate-100"
              >
                My Bookings
              </Link>
            )}

            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-brand-navy hover:bg-slate-100"
              >
                Admin Dashboard
              </Link>
            )}

            <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
              {isAuthenticated && user ? (
                <>
                  <div className="px-3 py-1 text-xs text-brand-muted">
                    Signed in as <strong className="text-brand-navy">{user.name}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-brand-error hover:bg-red-50"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 rounded-lg text-sm font-semibold text-brand-navy hover:bg-slate-100"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 rounded-lg bg-brand-primary text-white text-sm font-semibold text-center"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
