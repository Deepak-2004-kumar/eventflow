import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Briefcase,
  Calendar,
  CheckSquare,
  Ticket,
  Tags,
  CreditCard,
  FileBarChart2,
  BarChart3,
  ClipboardList,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  Download,
  FilePlus2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import NotificationBell from '../components/ui/NotificationBell';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/organizers', label: 'Organizers', icon: Briefcase },
  { to: '/admin/events', label: 'Events', icon: Calendar },
  { to: '/admin/approvals', label: 'Event Approvals', icon: CheckSquare },
  { to: '/admin/bookings', label: 'Bookings', icon: Ticket },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ClipboardList },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleExportData = async () => {
    try {
      const { data } = await api.get('/admin/dashboard');
      const blob = new Blob([JSON.stringify(data.data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `eventflow-admin-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Platform snapshot exported.');
    } catch {
      toast.error('Failed to export snapshot.');
    }
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
      isActive
        ? 'border border-cyan-400/40 bg-gradient-to-r from-[#EC4899]/25 via-[#8B5CF6]/20 to-[#06B6D4]/20 text-white shadow-[0_0_16px_rgba(6,182,212,0.2)]'
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`;

  const Sidebar = ({ isMobile = false }) => (
    <div className="flex h-full flex-col border-r border-cyan-500/15 bg-[#080E1A] text-white">
      <div className="flex h-16 items-center justify-between border-b border-cyan-500/15 px-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#EC4899] via-[#8B5CF6] to-[#06B6D4] text-white">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <span className="font-display text-sm font-extrabold tracking-tight text-white">
            EventFlow <span className="text-cyan-400">Admin</span>
          </span>
        </Link>
        {isMobile && (
          <button type="button" onClick={() => setSidebarOpen(false)} className="p-1 text-slate-400">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {ADMIN_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={linkClass}
          >
            <item.icon className="h-4 w-4 shrink-0 text-cyan-400" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-cyan-500/15 p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-dark flex min-h-screen bg-[#0B1221] text-white">
      <aside className="hidden w-60 shrink-0 lg:block no-print">
        <div className="sticky top-0 h-screen">
          <Sidebar />
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-68 max-w-[85vw]">
            <Sidebar isMobile />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Enterprise Admin Header */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-cyan-500/15 bg-[#080E1A]/90 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="font-display text-sm font-extrabold text-white sm:text-base">
                Welcome back, Admin
              </p>
              <p className="hidden text-[11px] text-cyan-300/80 sm:block">
                Enterprise Governance & Real-Time Operations
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/admin/users${globalSearch ? `?search=${encodeURIComponent(globalSearch)}` : ''}`);
            }}
            className="hidden max-w-xs flex-1 md:block"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Global search users, events..."
                className="w-full rounded-xl border border-cyan-500/25 bg-[#111C33] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportData}
              className="hidden items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-[#111C33] px-3 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/15 sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" /> Export Data
            </button>
            <Link
              to="/admin/reports"
              className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 sm:inline-flex"
            >
              <FilePlus2 className="h-3.5 w-3.5" /> Create Report
            </Link>
            <NotificationBell />
            <Link
              to="/admin/settings"
              title={user?.full_name}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#06B6D4] to-[#EC4899] text-xs font-bold text-white"
            >
              {user?.full_name?.charAt(0)?.toUpperCase() || 'A'}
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
