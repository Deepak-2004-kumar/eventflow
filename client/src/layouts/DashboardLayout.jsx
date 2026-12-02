import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  LayoutDashboard,
  Ticket,
  Calendar,
  Heart,
  User,
  LogOut,
  Menu,
  X,
  PlusCircle,
  BarChart3,
  QrCode,
  Users,
  ShieldCheck,
  Tags,
  ClipboardList,
  Briefcase,
  Compass,
  Bell,
  Settings,
  FileBarChart2,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/ui/NotificationBell';

const NAV_CONFIG = {
  attendee: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/events', label: 'Explore Events', icon: Compass },
    { to: '/dashboard/bookings', label: 'My Bookings', icon: Calendar },
    { to: '/dashboard/tickets', label: 'My Tickets', icon: Ticket },
    { to: '/dashboard/favorites', label: 'Favorites', icon: Heart },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
    { to: '/dashboard/become-organizer', label: 'Become Organizer', icon: Briefcase },
    { to: '/dashboard/profile', label: 'Profile', icon: User },
  ],
  organizer: [
    { to: '/organizer', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/organizer/events', label: 'My Events', icon: Calendar },
    { to: '/organizer/events/new', label: 'Create Event', icon: PlusCircle },
    { to: '/organizer/tickets', label: 'Ticket Management', icon: Ticket },
    { to: '/organizer/attendees', label: 'Attendees', icon: Users },
    { to: '/organizer/scanner', label: 'QR Scanner', icon: QrCode },
    { to: '/organizer/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/organizer/notifications', label: 'Notifications', icon: Bell },
    { to: '/organizer/settings', label: 'Settings', icon: Settings },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: ShieldCheck, end: true },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/applications', label: 'Organizers', icon: Briefcase },
    { to: '/admin/events', label: 'Events', icon: Calendar },
    { to: '/admin/bookings', label: 'Bookings', icon: Ticket },
    { to: '/admin/categories', label: 'Categories', icon: Tags },
    { to: '/admin/reports', label: 'Reports', icon: FileBarChart2 },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ClipboardList },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ],
};

export default function DashboardLayout({ portal }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  const items = NAV_CONFIG[portal] || NAV_CONFIG.attendee;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm font-medium transition-all ${
      collapsed ? 'justify-center' : ''
    } ${
      isActive
        ? 'bg-indigo-50 font-semibold text-[#6366F1]'
        : 'text-[#64748B] hover:bg-slate-100/80 hover:text-[#0F172A]'
    }`;

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex h-full flex-col border-r border-[#E2E8F0] bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          {(!collapsed || isMobile) && (
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0F172A]">
              Event<span className="text-[#6366F1]">Flow</span>
            </span>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-[#64748B] hover:text-[#0F172A]"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-slate-100 hover:text-[#0F172A]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {(!collapsed || isMobile) && (
        <div className="p-4">
          <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <p className="truncate text-sm font-bold text-[#0F172A]">{user?.full_name}</p>
            <p className="truncate text-xs text-[#64748B]">{user?.email}</p>
            <span className="mt-2 inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#6366F1]">
              {user?.role}
            </span>
          </div>
        </div>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            title={collapsed && !isMobile ? item.label : undefined}
            onClick={() => setSidebarOpen(false)}
            className={linkClass}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {(!collapsed || isMobile) && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[#E2E8F0] p-3">
        <button
          type="button"
          onClick={handleLogout}
          title={collapsed && !isMobile ? 'Logout' : undefined}
          className={`flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:block no-print ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw]">
            <SidebarContent isMobile />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] text-[#0F172A] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#64748B] capitalize">
              {portal} Workspace
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/events" className="hidden text-xs font-semibold text-[#6366F1] hover:underline sm:inline">
              Explore Events
            </Link>
            <NotificationBell />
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
