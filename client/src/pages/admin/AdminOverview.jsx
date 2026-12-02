import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  Briefcase,
  Calendar,
  DollarSign,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Activity,
  Search,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import PageTransition from '../../components/effects/PageTransition';
import AnimatedCounter from '../../components/effects/AnimatedCounter';
import { formatEventDate, formatMoney, formatRelativeTime } from '../../utils/format';

export default function AdminOverview() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [tableSearch, setTableSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await api.get('/admin/dashboard')).data.data,
  });

  const { data: allBookings = [] } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: async () => (await api.get('/admin/bookings')).data.data.bookings,
  });

  const { data: allEvents = [] } = useQuery({
    queryKey: ['admin-events'],
    queryFn: async () => (await api.get('/admin/events')).data.data.events,
  });

  const moderateMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/events/${id}/approve`, { status }),
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (isLoading) {
    return <div className="h-80 animate-pulse rounded-2xl bg-[#111C33]" />;
  }

  const kpis = data?.kpis || {};
  const monthlyTrends = data?.monthlyTrends || [];
  const userGrowth = data?.userGrowth || [];
  const eventGrowth = data?.eventGrowth || [];
  const recentUsers = data?.recentUsers || [];
  const pendingEventsList = data?.pendingEventsList || [];
  const recentLogs = data?.recentLogs || [];

  const filteredEvents = allEvents
    .filter((e) => !tableSearch || e.title?.toLowerCase().includes(tableSearch.toLowerCase()))
    .slice(0, 5);

  return (
    <PageTransition className="space-y-6">
      {/* 4 Enterprise Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total Users', val: kpis.total_users || 0, sub: 'Registered accounts', icon: Users, border: 'border-cyan-500/30', iconBg: 'from-[#06B6D4] to-[#3B82F6]' },
          { label: 'Total Organizers', val: kpis.total_organizers || 0, sub: `${kpis.pending_organizer_apps || 0} pending apps`, icon: Briefcase, border: 'border-purple-500/30', iconBg: 'from-[#8B5CF6] to-[#6366F1]' },
          { label: 'Total Events', val: kpis.total_events || 0, sub: `${kpis.pending_events || 0} awaiting approval`, icon: Calendar, border: 'border-pink-500/30', iconBg: 'from-[#EC4899] to-[#8B5CF6]' },
          { label: 'Total Revenue', val: kpis.platform_revenue || 0, prefix: '$', decimals: 2, sub: `${kpis.total_bookings || 0} confirmed orders`, icon: DollarSign, border: 'border-emerald-500/30', iconBg: 'from-[#10B981] to-[#06B6D4]' },
        ].map((c) => (
          <div key={c.label} className={`rounded-2xl border ${c.border} bg-[#111C33] p-5 shadow-lg`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{c.label}</p>
                <p className="mt-2 font-display text-3xl font-extrabold text-white">
                  <AnimatedCounter value={c.val} prefix={c.prefix || ''} decimals={c.decimals || 0} />
                </p>
                <p className="mt-1 text-xs text-cyan-300/80">{c.sub}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${c.iconBg} text-white`}>
                <c.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Analytics + Right Compact Widgets */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-9">
          {/* Total Revenue & Booking Trends */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-cyan-500/20 bg-[#111C33] p-5">
              <h2 className="font-display text-sm font-bold text-white">
                Total Revenue & Booking Trends
              </h2>
              <div className="mt-4 h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyTrends}>
                    <defs>
                      <linearGradient id="adminCyan" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.12)" />
                    <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#080E1A', borderColor: '#06B6D4', borderRadius: 12 }} />
                    <Legend />
                    <Area type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#22D3EE" fill="url(#adminCyan)" />
                    <Area type="monotone" dataKey="bookings" name="Bookings" stroke="#EC4899" fill="#EC4899" fillOpacity={0.12} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* User Growth & Event Growth */}
            <div className="rounded-2xl border border-pink-500/20 bg-[#111C33] p-5">
              <h2 className="font-display text-sm font-bold text-white">
                User Growth & Event Velocity
              </h2>
              <div className="mt-4 h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={userGrowth.map((u, idx) => ({
                      month: u.month,
                      users: u.users,
                      events: eventGrowth[idx]?.events || 0,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,72,153,0.12)" />
                    <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#080E1A', borderColor: '#EC4899', borderRadius: 12 }} />
                    <Legend />
                    <Bar dataKey="users" name="Users" fill="#EC4899" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="events" name="Events" fill="#8B5CF6" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Platform Performance */}
          <div className="rounded-2xl border border-cyan-500/20 bg-[#111C33] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white">Platform Performance Curve</h2>
              <Link to="/admin/analytics" className="text-xs font-semibold text-cyan-400 hover:underline">
                Full Analytics &rarr;
              </Link>
            </div>
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.12)" />
                  <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: '#080E1A', borderColor: '#8B5CF6', borderRadius: 12 }} />
                  <Line type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#22D3EE" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="bookings" name="Bookings" stroke="#A855F7" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Panel: Compact Analytics Widgets */}
        <div className="space-y-4 lg:col-span-3">
          <div className="rounded-2xl border border-pink-500/30 bg-gradient-to-br from-[#111C33] to-[#1E1638] p-5">
            <div className="flex items-center gap-2 text-pink-400">
              <ShieldAlert className="h-4 w-4" />
              <span className="text-xs font-bold uppercase">Moderation Queue</span>
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold text-white">
              {kpis.pending_events || 0}
            </p>
            <p className="mt-1 text-xs text-slate-400">Events awaiting review</p>
            <Link to="/admin/approvals" className="mt-3 inline-block text-xs font-semibold text-cyan-400 hover:underline">
              Review Queue &rarr;
            </Link>
          </div>

          <div className="rounded-2xl border border-cyan-500/25 bg-[#111C33] p-5">
            <p className="text-xs font-bold uppercase text-cyan-400">Tickets Sold</p>
            <p className="mt-2 font-display text-3xl font-extrabold text-white">
              <AnimatedCounter value={kpis.total_tickets_sold || 0} />
            </p>
            <p className="mt-1 text-xs text-slate-400">Across all published events</p>
          </div>

          <div className="rounded-2xl border border-purple-500/25 bg-[#111C33] p-5">
            <p className="text-xs font-bold uppercase text-purple-300">Organizer Apps</p>
            <p className="mt-2 font-display text-3xl font-extrabold text-white">
              {kpis.pending_organizer_apps || 0}
            </p>
            <Link to="/admin/organizers" className="mt-2 inline-block text-xs font-semibold text-pink-400 hover:underline">
              Review Applicants &rarr;
            </Link>
          </div>

          <div className="rounded-2xl border border-cyan-500/20 bg-[#111C33] p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-emerald-400">
              <Activity className="h-3.5 w-3.5" /> System Health
            </div>
            <p className="mt-2 text-sm font-bold text-white">PostgreSQL + RBAC Active</p>
            <p className="mt-0.5 text-xs text-slate-400">Audit logging & rate limiters enabled</p>
          </div>
        </div>
      </div>

      {/* Bottom Tables: Pending Approvals, Recent Users, Recent Events, Recent Transactions, Platform Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pending Event Approvals */}
        <div className="rounded-2xl border border-pink-500/25 bg-[#111C33] overflow-hidden">
          <div className="flex items-center justify-between border-b border-cyan-500/15 px-5 py-4">
            <h2 className="font-display text-sm font-bold text-white">Pending Event Approvals</h2>
            <Link to="/admin/approvals" className="text-xs font-semibold text-pink-400 hover:underline">
              View all
            </Link>
          </div>
          {pendingEventsList.length === 0 ? (
            <p className="p-6 text-xs text-slate-400">All submitted events have been moderated.</p>
          ) : (
            <div className="divide-y divide-cyan-500/10">
              {pendingEventsList.map((ev) => (
                <div key={ev.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-white">{ev.title}</p>
                    <p className="text-xs text-slate-400">
                      {ev.organizer_name} &bull; {ev.city} &bull; {formatEventDate(ev.start_time, 'MMM d')}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => moderateMutation.mutate({ id: ev.id, status: 'published' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/20 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/30"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => moderateMutation.mutate({ id: ev.id, status: 'draft' })}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/30"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Registrations */}
        <div className="rounded-2xl border border-cyan-500/20 bg-[#111C33] overflow-hidden">
          <div className="flex items-center justify-between border-b border-cyan-500/15 px-5 py-4">
            <h2 className="font-display text-sm font-bold text-white">Recent Users</h2>
            <Link to="/admin/users" className="text-xs font-semibold text-cyan-400 hover:underline">
              All users
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-cyan-500/10 text-left text-xs">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10">
                {recentUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-white">{u.full_name}</p>
                      <p className="text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-5 py-3 capitalize text-cyan-300">{u.role}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={u.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Events Table with Search */}
        <div className="rounded-2xl border border-cyan-500/20 bg-[#111C33] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/15 px-5 py-3.5">
            <h2 className="font-display text-sm font-bold text-white">Recent Events</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter events..."
                className="rounded-lg border border-cyan-500/25 bg-[#080E1A] py-1 pl-8 pr-2.5 text-xs text-white focus:outline-none"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-cyan-500/10 text-left text-xs">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Sold</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-5 py-3 font-semibold text-white">{ev.title}</td>
                    <td className="px-5 py-3 text-cyan-300">{ev.tickets_sold}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={ev.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Transactions + Platform Activity */}
        <div className="rounded-2xl border border-cyan-500/20 bg-[#111C33] overflow-hidden">
          <div className="flex items-center justify-between border-b border-cyan-500/15 px-5 py-4">
            <h2 className="font-display text-sm font-bold text-white">Recent Transactions & Activity</h2>
            <Link to="/admin/payments" className="text-xs font-semibold text-pink-400 hover:underline">
              Payments
            </Link>
          </div>
          <div className="divide-y divide-cyan-500/10">
            {allBookings.slice(0, 3).map((b) => (
              <div key={b.id} className="flex items-center justify-between px-5 py-3 text-xs">
                <div>
                  <p className="font-semibold text-white">{b.customer_name}</p>
                  <p className="text-slate-400">{b.booking_reference} &bull; {b.event_title}</p>
                </div>
                <span className="font-bold text-cyan-300">{formatMoney(b.total_amount)}</span>
              </div>
            ))}
            {recentLogs.slice(0, 3).map((log) => (
              <div key={log.id} className="flex items-center justify-between bg-white/[0.02] px-5 py-2.5 text-xs">
                <span className="font-mono text-pink-300">{log.action}</span>
                <span className="text-slate-400">{formatRelativeTime(log.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
