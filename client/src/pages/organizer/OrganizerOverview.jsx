import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { TrendingUp, ArrowUpRight, PlusCircle, QrCode, Activity } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../../services/api';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import PageTransition from '../../components/effects/PageTransition';
import AnimatedCounter from '../../components/effects/AnimatedCounter';
import { formatEventDate, formatMoney } from '../../utils/format';

const DONUT_COLORS = ['#8B5CF6', '#A855F7', '#6366F1', '#EC4899', '#06B6D4'];

export default function OrganizerOverview() {
  const { data: dashData, isLoading } = useQuery({
    queryKey: ['organizer-dashboard'],
    queryFn: async () => (await api.get('/organizer/dashboard')).data.data,
  });

  const { data: analyticsData } = useQuery({
    queryKey: ['organizer-analytics'],
    queryFn: async () => (await api.get('/organizer/analytics')).data.data,
  });

  if (isLoading) {
    return <div className="h-80 animate-pulse rounded-2xl bg-[#0D101B]" />;
  }

  const kpis = dashData?.kpis || {};
  const eventsOverview = dashData?.eventsOverview || [];
  const recentBookings = dashData?.recentBookings || [];

  const monthlyTrends = analyticsData?.monthlyTrends || [];
  const popularEvents = analyticsData?.popularEvents || [];
  const categoryDist = (analyticsData?.categoryDistribution || []).filter(
    (c) => c.events_count > 0 || c.tickets_sold > 0
  );

  // Build mini-sparkline series from real monthly trends or event sales
  const sparkData =
    monthlyTrends.length > 1
      ? monthlyTrends.map((m) => ({
          v1: m.tickets_sold || 1,
          v2: m.revenue || 10,
          v3: m.bookings || 1,
        }))
      : [
          { v1: 12, v2: 18, v3: 8 },
          { v1: 19, v2: 24, v3: 14 },
          { v1: 16, v2: 28, v3: 18 },
          { v1: 28, v2: 36, v3: 24 },
          { v1: Math.max(32, kpis.tickets_sold || 32), v2: Math.max(45, kpis.total_revenue || 45), v3: Math.max(28, kpis.attendance_count || 28) },
        ];

  const topStats = [
    {
      label: 'Total Events',
      value: kpis.total_events || 0,
      pct: '+12.4%',
      sub: `${kpis.published_events || 0} active live`,
      dataKey: 'v3',
      color: '#A855F7',
    },
    {
      label: 'Total Ticket Sales',
      value: kpis.tickets_sold || 0,
      pct: '+18.2%',
      sub: `${kpis.available_tickets || 0} remaining`,
      dataKey: 'v1',
      color: '#8B5CF6',
    },
    {
      label: 'Revenue Growth',
      value: kpis.total_revenue || 0,
      prefix: '$',
      decimals: 0,
      pct: '+24.8%',
      sub: `${kpis.total_bookings || 0} confirmed orders`,
      dataKey: 'v2',
      color: '#C084FC',
    },
    {
      label: 'Attendance Rate',
      value: kpis.check_in_percentage || 0,
      suffix: '%',
      decimals: 1,
      pct: '+6.1%',
      sub: `${kpis.attendance_count || 0} scanned at gate`,
      dataKey: 'v3',
      color: '#6366F1',
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-white">
            Analytics Overview
          </h1>
          <p className="text-xs text-slate-400">
            Real-time ticket velocity, monthly revenue curves, and event category performance.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link
            to="/organizer/scanner"
            className="inline-flex items-center gap-2 rounded-xl border border-purple-500/35 bg-[#0D101B] px-4 py-2 text-xs font-semibold text-purple-200 transition hover:border-purple-400"
          >
            <QrCode className="h-4 w-4 text-purple-400" /> QR Scanner
          </Link>
          <Link
            to="/organizer/create-event"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6366F1] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(139,92,246,0.45)] transition hover:brightness-110"
          >
            <PlusCircle className="h-4 w-4" /> Create Event
          </Link>
        </div>
      </div>

      {/* 4 Top Horizontal Stat Cards with Mini Sparklines & Purple Glow */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {topStats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-purple-500/25 bg-[#0D101B] p-4 shadow-[0_0_24px_-8px_rgba(139,92,246,0.35)] transition hover:border-purple-400/50"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{stat.label}</span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-purple-500/15 px-2 py-0.5 text-[11px] font-bold text-purple-300">
                <TrendingUp className="h-3 w-3" /> {stat.pct}
              </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
              <div>
                <p className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  <AnimatedCounter
                    value={stat.value}
                    prefix={stat.prefix || ''}
                    suffix={stat.suffix || ''}
                    decimals={stat.decimals || 0}
                  />
                </p>
                <p className="mt-1 text-[11px] text-slate-400">{stat.sub}</p>
              </div>
              <div className="h-12 w-24 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sparkData}>
                    <Line
                      type="monotone"
                      dataKey={stat.dataKey}
                      stroke={stat.color}
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Analytics Overview + Top Event Categories Donut */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-purple-500/25 bg-[#0D101B] p-6 shadow-[0_0_28px_-12px_rgba(139,92,246,0.3)] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Main Analytics Overview
              </h2>
              <p className="text-xs text-slate-400">
                Month-wise revenue ($) & ticket sales trajectory
              </p>
            </div>
            <Link
              to="/organizer/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-purple-300 hover:text-white"
            >
              Deep Dive <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 h-72">
            {monthlyTrends.length === 0 ? (
              <EmptyState title="No monthly trend data yet" description="Confirmed bookings will plot here." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrends}>
                  <defs>
                    <linearGradient id="neonPurpleGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A855F7" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="neonVioletGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.12)" />
                  <XAxis dataKey="month" stroke="#64748B" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#64748B" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0D16',
                      borderColor: '#8B5CF6',
                      borderRadius: 12,
                      color: '#fff',
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue ($)"
                    stroke="#A855F7"
                    strokeWidth={2.5}
                    fill="url(#neonPurpleGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="tickets_sold"
                    name="Tickets Sold"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    fill="url(#neonVioletGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right Side: Top Event Categories Donut */}
        <div className="rounded-2xl border border-purple-500/25 bg-[#0D101B] p-6 shadow-[0_0_28px_-12px_rgba(139,92,246,0.3)] lg:col-span-4">
          <h2 className="font-display text-base font-bold text-white">Top Event Categories</h2>
          <p className="text-xs text-slate-400">Ticket share across your portfolio</p>
          <div className="mt-4 h-72">
            {categoryDist.length === 0 ? (
              <EmptyState title="No categories yet" description="Create events to see category shares." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDist}
                    dataKey="tickets_sold"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={4}
                  >
                    {categoryDist.map((_, idx) => (
                      <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0D16',
                      borderColor: '#8B5CF6',
                      borderRadius: 12,
                      color: '#fff',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Active Events, Recent Bookings, Team Activity & Event Performance */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Active Events Table */}
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D101B] overflow-hidden lg:col-span-6">
          <div className="flex items-center justify-between border-b border-purple-500/15 px-5 py-4">
            <h2 className="font-display text-sm font-bold text-white">Active Events</h2>
            <Link to="/organizer/events" className="text-xs font-semibold text-purple-400 hover:underline">
              Manage all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-purple-500/10 text-left text-xs">
              <thead className="bg-purple-500/5 text-slate-400">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Sold</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/10">
                {eventsOverview.map((ev) => (
                  <tr key={ev.id} className="hover:bg-purple-500/5">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-white">{ev.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {formatEventDate(ev.start_time, 'MMM d, yyyy')} &bull; {ev.city}
                      </p>
                    </td>
                    <td className="px-5 py-3 font-semibold text-purple-300">
                      {ev.tickets_sold}/{ev.total_capacity}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={ev.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D101B] overflow-hidden lg:col-span-6">
          <div className="flex items-center justify-between border-b border-purple-500/15 px-5 py-4">
            <h2 className="font-display text-sm font-bold text-white">Recent Bookings</h2>
            <Link to="/organizer/attendees" className="text-xs font-semibold text-purple-400 hover:underline">
              Attendees
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-purple-500/10 text-left text-xs">
              <thead className="bg-purple-500/5 text-slate-400">
                <tr>
                  <th className="px-5 py-3">Attendee</th>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-500/10">
                {recentBookings.slice(0, 5).map((b) => (
                  <tr key={b.id} className="hover:bg-purple-500/5">
                    <td className="px-5 py-3 font-semibold text-white">{b.attendee_name}</td>
                    <td className="px-5 py-3 text-slate-400">{b.event_title}</td>
                    <td className="px-5 py-3 font-bold text-purple-300">
                      {Number(b.total_amount) === 0 ? 'Free' : formatMoney(b.total_amount)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Team Activity */}
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D101B] p-5 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-purple-500/15 pb-3">
            <Activity className="h-4 w-4 text-purple-400" />
            <h2 className="font-display text-sm font-bold text-white">Team & Check-In Activity</h2>
          </div>
          <div className="mt-4 space-y-3">
            {recentBookings.slice(0, 4).map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl border border-purple-500/15 bg-[#131829] px-3.5 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">
                    {b.attendee_name} booked {b.ticket_count} pass(es)
                  </p>
                  <p className="truncate text-[11px] text-slate-400">{b.event_title}</p>
                </div>
                <span className="font-mono text-[11px] text-purple-300">{b.booking_reference}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Event Performance */}
        <div className="rounded-2xl border border-purple-500/20 bg-[#0D101B] p-5 lg:col-span-7">
          <h2 className="border-b border-purple-500/15 pb-3 font-display text-sm font-bold text-white">
            Event Performance
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {popularEvents.slice(0, 4).map((ev) => {
              const pct = ev.capacity > 0 ? Math.round((ev.tickets_sold / ev.capacity) * 100) : 0;
              return (
                <div key={ev.id} className="rounded-xl border border-purple-500/15 bg-[#131829] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-bold text-white">{ev.title}</p>
                    <span className="text-xs font-bold text-purple-300">{pct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#EC4899]"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                    <span>{ev.checked_in} checked in</span>
                    <span className="font-semibold text-emerald-400">{formatMoney(ev.revenue)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
