import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { api } from '../../services/api';
import EmptyState from '../../components/ui/EmptyState';

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function OrganizerAnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['organizer-analytics'],
    queryFn: async () => (await api.get('/organizer/analytics')).data.data,
  });

  if (isLoading) {
    return <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />;
  }

  const monthlyTrends = data?.monthlyTrends || [];
  const popularEvents = data?.popularEvents || [];
  const categoryDistribution = data?.categoryDistribution || [];
  const attendance = data?.attendanceBreakdown || {
    checked_in: 0,
    pending_check_in: 0,
    cancelled: 0,
  };

  const attendanceChartData = [
    { name: 'Checked In', value: attendance.checked_in },
    { name: 'Pending Entry', value: attendance.pending_check_in },
    { name: 'Cancelled', value: attendance.cancelled },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-950">Organizer Analytics</h1>
        <p className="text-sm text-slate-500">
          Real-time sales velocity, revenue trends, event popularity, and check-in telemetry.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Revenue & Sales */}
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Monthly Revenue & Bookings</h2>
          <div className="mt-4 h-72">
            {monthlyTrends.length === 0 ? (
              <EmptyState icon={BarChart3} title="No monthly revenue yet" description="Confirmed paid bookings will plot here." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrends}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue ($)"
                    stroke="#6366f1"
                    fillOpacity={1}
                    fill="url(#revGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="tickets_sold"
                    name="Tickets Sold"
                    stroke="#8b5cf6"
                    fillOpacity={0.1}
                    fill="#8b5cf6"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Popular Events */}
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Event Popularity (Tickets Sold)</h2>
          <div className="mt-4 h-72">
            {popularEvents.length === 0 ? (
              <EmptyState icon={BarChart3} title="No events yet" description="Create events to compare ticket demand." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={popularEvents}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="title" tick={{ fontSize: 11 }} interval={0} angle={-12} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="tickets_sold" name="Tickets Sold" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="checked_in" name="Checked In" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Attendance Breakdown */}
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Attendance & Check-In Breakdown</h2>
          <div className="mt-4 h-72">
            {attendanceChartData.length === 0 ? (
              <EmptyState icon={BarChart3} title="No tickets issued yet" description="Ticket check-in ratios will render once attendees register." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={attendanceChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={4}
                  >
                    {attendanceChartData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Distribution */}
        <div className="card p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">Category Distribution</h2>
          <div className="mt-4 h-72">
            {categoryDistribution.length === 0 ? (
              <EmptyState icon={BarChart3} title="No category metrics yet" description="Events across categories will appear here." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="tickets_sold" name="Tickets Sold" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
