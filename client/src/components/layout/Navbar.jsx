import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Menu,
  X,
  Search,
  LayoutDashboard,
  Ticket,
  LogOut,
  User,
  CalendarPlus,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../ui/NotificationBell';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isDarkPage =
    location.pathname === '/' ||
    location.pathname === '/explore' ||
    location.pathname === '/events' ||
    location.pathname === '/categories' ||
    location.pathname === '/about';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const handleNavSearch = (e) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/explore${navSearch.trim() ? `?search=${encodeURIComponent(navSearch.trim())}` : ''}`);
  };

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'organizer'
      ? '/organizer/dashboard'
      : '/attendee/dashboard';

  const navClass = ({ isActive }) =>
    `relative py-1 text-sm font-medium transition-colors ${
      isDarkPage
        ? isActive
          ? 'text-white font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-gradient-to-r after:from-[#7C3AED] after:to-[#EC4899]'
          : 'text-slate-300 hover:text-white'
        : isActive
        ? 'text-[#6366F1] font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-[#6366F1]'
        : 'text-[#64748B] hover:text-[#0F172A]'
    }`;

  return (
    <header
      className={`fixed left-0 right-0 top-0 z-40 transition-all duration-300 no-print ${
        isDarkPage
          ? scrolled
            ? 'border-b border-purple-500/25 bg-[#07051A]/90 shadow-[0_4px_24px_rgba(7,5,26,0.65)] backdrop-blur-xl'
            : 'border-b border-white/10 bg-[#07051A]/35 backdrop-blur-md'
          : 'border-b border-[#E2E8F0]/80 bg-white/90 shadow-sm backdrop-blur-xl'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] via-[#A855F7] to-[#EC4899] text-white shadow-[0_0_16px_rgba(168,85,247,0.6)]">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <span
            className={`font-display text-xl font-extrabold tracking-tight ${
              isDarkPage ? 'text-white' : 'text-[#0F172A]'
            }`}
          >
            Event
            <span className="bg-gradient-to-r from-[#A855F7] to-[#EC4899] bg-clip-text text-transparent">
              Flow
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <NavLink to="/" end className={navClass}>
            Home
          </NavLink>
          <NavLink to="/explore" className={navClass}>
            Explore Events
          </NavLink>
          <NavLink to="/categories" className={navClass}>
            Categories
          </NavLink>
          <NavLink to="/about" className={navClass}>
            About
          </NavLink>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {searchOpen ? (
            <form onSubmit={handleNavSearch} className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search events..."
                className={`w-44 rounded-xl border px-3 py-1.5 text-xs focus:outline-none ${
                  isDarkPage
                    ? 'border-purple-400/40 bg-[#0B0A27] text-white placeholder-slate-400'
                    : 'border-[#E2E8F0] bg-white text-[#0F172A]'
                }`}
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className={`p-1 ${isDarkPage ? 'text-slate-300' : 'text-slate-500'}`}
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search events"
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                isDarkPage
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:border-purple-400/50 hover:text-white'
                  : 'border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          {isAuthenticated ? (
            <>
              <NotificationBell />
              <Link
                to={dashboardPath}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                  isDarkPage
                    ? 'border-purple-400/35 bg-white/10 text-white hover:bg-white/15'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:border-indigo-200'
                }`}
              >
                {user.role === 'admin' ? (
                  <ShieldCheck className="h-4 w-4 text-[#EC4899]" />
                ) : user.role === 'organizer' ? (
                  <CalendarPlus className="h-4 w-4 text-[#A855F7]" />
                ) : (
                  <LayoutDashboard className="h-4 w-4 text-[#06B6D4]" />
                )}
                <span>Dashboard</span>
              </Link>
              <Link
                to="/attendee/profile"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-xs font-bold text-white shadow-sm"
                title={user.full_name}
              >
                {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                  isDarkPage
                    ? 'border-white/20 text-slate-200 hover:bg-rose-500/20 hover:text-rose-200'
                    : 'border-[#E2E8F0] text-[#64748B] hover:bg-rose-50 hover:text-rose-600'
                }`}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  isDarkPage
                    ? 'border border-white/20 bg-white/5 text-white hover:bg-white/15'
                    : 'btn-secondary'
                }`}
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#EC4899] px-4 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(168,85,247,0.5)] transition hover:brightness-110"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {isAuthenticated && <NotificationBell />}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle Menu"
            className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
              isDarkPage
                ? 'border-white/20 bg-white/10 text-white'
                : 'border-[#E2E8F0] text-[#0F172A]'
            }`}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-purple-500/20 bg-[#07051A] px-4 py-4 text-white shadow-xl md:hidden">
          <div className="flex flex-col gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-white/10">
              Home
            </Link>
            <Link to="/explore" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-white/10">
              Explore Events
            </Link>
            <Link to="/categories" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-white/10">
              Categories
            </Link>
            <Link to="/about" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-white/10">
              About
            </Link>
            {isAuthenticated ? (
              <div className="mt-2 space-y-2 border-t border-white/10 pt-3">
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-purple-300 hover:bg-white/10">
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                <Link to="/attendee/tickets" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-white/10">
                  <Ticket className="h-4 w-4" /> My Tickets
                </Link>
                <Link to="/attendee/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium hover:bg-white/10">
                  <User className="h-4 w-4" /> Profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-rose-400 hover:bg-rose-500/15"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-xl border border-white/20 py-2 text-center text-sm font-semibold">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] py-2 text-center text-sm font-semibold text-white">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
