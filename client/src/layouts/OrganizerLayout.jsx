import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  LayoutDashboard,
  Calendar,
  PlusCircle,
  Ticket,
  Users,
  BarChart3,
  DollarSign,
  QrCode,
  Settings,
  HelpCircle,
  LogOut,
  Menu,
  X,
  Search,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/ui/NotificationBell';

const ORGANIZER_NAV = [
  { to: '/organizer/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/organizer/events', label: 'My Events', icon: Calendar },
  { to: '/organizer/create-event', label: 'Create Event', icon: PlusCircle },
  { to: '/organizer/tickets', label: 'Ticket Management', icon: Ticket },
  { to: '/organizer/attendees', label: 'Attendees', icon: Users },
  { to: '/organizer/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/organizer/revenue', label: 'Revenue', icon: DollarSign },
  { to: '/organizer/scanner', label: 'QR Scanner', icon: QrCode },
  { to: '/organizer/settings', label: 'Settings', icon: Settings },
  { to: '/organizer/help', label: 'Help', icon: HelpCircle },
];

export default function OrganizerLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/organizer/attendees${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ''}`);
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
      isActive
        ? 'border border-purple-500/40 bg-gradient-to-r from-purple-600/30 to-violet-600/20 text-white shadow-[0_0_18px_rgba(139,92,246,0.3)]'
        : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
    }`;

  const Sidebar = ({ isMobile = false }) => (
    <div className="flex h-full flex-col border-r border-purple-500/20 bg-[#0A0D16] text-white">
      <div className="flex h-16 items-center justify-between border-b border-purple-500/15 px-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] text-white shadow-[0_0_16px_rgba(139,92,246,0.5)]">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="font-display text-base font-extrabold tracking-tight text-white">
            Event<span className="text-purple-400">Flow</span>
          </span>
        </Link>
        {isMobile && (
          <button type="button" onClick={() => setSidebarOpen(false)} className="p-1 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ORGANIZER_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={linkClass}
          >
            <item.icon className="h-4 w-4 shrink-0 text-purple-400" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-purple-500/15 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="organizer-dark flex min-h-screen bg-[#06070B] text-white">
      <aside className="hidden w-56 shrink-0 lg:block no-print">
        <div className="sticky top-0 h-screen">
          <Sidebar />
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64">
            <Sidebar isMobile />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-purple-500/15 bg-[#090B12]/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/30 text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-sm font-bold text-white sm:text-base">
              Organizer Analytics
            </span>
          </div>

          <form onSubmit={handleSearch} className="hidden max-w-xs flex-1 md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search attendees, tickets..."
                className="w-full rounded-xl border border-purple-500/25 bg-[#0D101B] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-purple-400 focus:outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-2.5">
            <Link
              to="/organizer/notifications"
              aria-label="Messages"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/25 bg-[#0D101B] text-slate-300 transition hover:border-purple-400 hover:text-white"
            >
              <MessageSquare className="h-4 w-4" />
            </Link>
            <NotificationBell />
            <Link
              to="/organizer/settings"
              title={user?.full_name}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6366F1] text-xs font-bold text-white shadow-[0_0_12px_rgba(139,92,246,0.45)]"
            >
              {user?.full_name?.charAt(0)?.toUpperCase() || 'O'}
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
