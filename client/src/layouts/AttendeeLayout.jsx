import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  Sparkles,
  LayoutDashboard,
  Compass,
  Calendar,
  CalendarDays,
  Ticket,
  Heart,
  Bell,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/ui/NotificationBell';

const ATTENDEE_NAV = [
  { to: '/attendee/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/explore', label: 'Explore Events', icon: Compass },
  { to: '/attendee/bookings', label: 'My Bookings', icon: Calendar },
  { to: '/attendee/tickets', label: 'My Tickets', icon: Ticket },
  { to: '/attendee/favorites', label: 'Favorites', icon: Heart },
  { to: '/attendee/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/attendee/notifications', label: 'Notifications', icon: Bell },
  { to: '/attendee/profile', label: 'Profile', icon: User },
  { to: '/attendee/settings', label: 'Settings', icon: Settings },
];

export default function AttendeeLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/explore${searchTerm.trim() ? `?search=${encodeURIComponent(searchTerm.trim())}` : ''}`);
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? 'bg-white text-[#5B21B6] font-semibold shadow-sm'
        : 'text-purple-100 hover:bg-white/15 hover:text-white'
    }`;

  const Sidebar = ({ isMobile = false }) => (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#6D28D9] via-[#7C3AED] to-[#5B21B6] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/15 px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight text-white">
            EventFlow
          </span>
        </Link>
        {isMobile && (
          <button type="button" onClick={() => setSidebarOpen(false)} className="p-1 text-purple-100">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {ATTENDEE_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={linkClass}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/15 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-purple-100 transition hover:bg-white/15 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F5FF] text-[#0F172A]">
      <aside className="hidden w-64 shrink-0 lg:block no-print">
        <div className="sticky top-0 h-screen">
          <Sidebar />
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-purple-950/40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw]">
            <Sidebar isMobile />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Light Lavender & White Top Navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-purple-100 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-200 text-[#6D28D9] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleSearch} className="relative hidden w-64 sm:block md:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-purple-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search upcoming events..."
                className="w-full rounded-2xl border border-purple-100 bg-[#F7F5FF] py-2 pl-10 pr-4 text-xs text-[#0F172A] placeholder-slate-400 focus:border-[#7C3AED] focus:bg-white focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-slate-500 md:inline">
              {format(new Date(), 'EEEE, MMM d, yyyy')}
            </span>
            <Link
              to="/attendee/settings"
              aria-label="Settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-100 bg-[#F7F5FF] text-[#6D28D9] transition hover:bg-purple-100"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <NotificationBell />
            <Link
              to="/attendee/profile"
              className="flex items-center gap-2 rounded-2xl border border-purple-100 bg-[#F7F5FF] py-1 pl-1 pr-3"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#6D28D9] text-xs font-bold text-white">
                {user?.full_name?.charAt(0)?.toUpperCase() || 'A'}
              </span>
              <span className="hidden text-xs font-semibold text-[#0F172A] sm:inline">
                {user?.full_name}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
