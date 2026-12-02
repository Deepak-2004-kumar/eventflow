import { useQuery } from '@tanstack/react-query';
import { DollarSign, TrendingUp, Ticket } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api } from '../../services/api';
import PageTransition from '../../components/effects/PageTransition';
import GradientText from '../../components/effects/GradientText';
import AnimatedCounter from '../../components/effects/AnimatedCounter';
import { formatMoney } from '../../utils/format';

export default function OrganizerRevenuePage() {
  const { data: dashData } = useQuery({
    queryKey: ['organizer-dashboard'],
    queryFn: async () => (await api.get('/organizer/dashboard')).data.data,
  });

  const { data: analyticsData } = useQuery({
    queryKey: ['organizer-analytics'],
    queryFn: async () => (await api.get('/organizer/analytics')).data.data,
  });

  const kpis = dashData?.kpis || {};
  const monthlyTrends = analyticsData?.monthlyTrends || [];
  const popularEvents = analyticsData?.popularEvents || [];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Revenue & <GradientText variant="cyan-blue">Payout Ledger</GradientText>
        </h1>
        <p className="text-sm text-slate-400">
          Track gross ticket revenue, order volume, and per-event earnings.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Gross Revenue</p>
              <p className="mt-2 font-display text-3xl font-extrabold text-emerald-400">
                <AnimatedCounter value={kpis.total_revenue || 0} prefix="$" decimals={2} />
              </p>
            </div>
            <DollarSign className="h-8 w-8 text-emerald-400" />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Paid & Confirmed Orders</p>
              <p className="mt-2 font-display text-3xl font-extrabold text-white">
                <AnimatedCounter value={kpis.total_bookings || 0} />
              </p>
            </div>
            <TrendingUp className="h-8 w-8 text-violet-400" />
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Tickets Sold</p>
              <p className="mt-2 font-display text-3xl font-extrabold text-cyan-300">
                <AnimatedCounter value={kpis.tickets_sold || 0} />
              </p>
            </div>
            <Ticket className="h-8 w-8 text-cyan-400" />
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-display text-base font-bold text-white">Monthly Revenue Growth</h2>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyTrends}>
              <defs>
                <linearGradient id="revCyan" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 12 }} />
              <YAxis stroke="#94a3b8" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#06B6D4', borderRadius: 12 }} />
              <Area type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#06B6D4" fill="url(#revCyan)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-base font-bold text-white">Revenue by Event</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-left text-sm">
            <thead className="bg-white/5 text-xs font-bold uppercase text-slate-400">
              <tr>
                <th className="px-6 py-3">Event</th>
                <th className="px-6 py-3">Tickets Sold</th>
                <th className="px-6 py-3">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {popularEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-6 py-3.5 font-semibold text-white">{ev.title}</td>
                  <td className="px-6 py-3.5 text-slate-300">{ev.tickets_sold}</td>
                  <td className="px-6 py-3.5 font-bold text-emerald-400">{formatMoney(ev.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PageTransition>
  );
}
