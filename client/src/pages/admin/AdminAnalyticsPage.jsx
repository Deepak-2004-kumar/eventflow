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
import PageTransition from '../../components/effects/PageTransition';
import EmptyState from '../../components/ui/EmptyState';

const COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#06B6D4', '#10B981', '#F59E0B'];

export default function AdminAnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await api.get('/admin/dashboard')).data.data,
  });

  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-[18px] bg-slate-200" />;
  }

  const monthlyTrends = data?.monthlyTrends || [];
  const categoryDistribution = data?.categoryDistribution || [];
  const statusBreakdown = data?.eventStatusBreakdown || [];
  const userGrowth = data?.userGrowth || [];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">Platform Analytics</h1>
        <p className="text-sm text-[#64748B]">
          Deep-dive cross-platform revenue, user registration velocity, and event distribution.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-display text-base font-bold text-[#0F172A]">Revenue & Bookings Trend</h2>
          <div className="mt-4 h-72">
            {monthlyTrends.length === 0 ? (
              <EmptyState icon={BarChart3} title="No booking data" description="Confirmed platform orders will appear here." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#6366F1" fill="#6366F1" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="bookings" name="Bookings" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.12} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-base font-bold text-[#0F172A]">User Acquisition Trend</h2>
          <div className="mt-4 h-72">
            {userGrowth.length === 0 ? (
              <EmptyState icon={BarChart3} title="No user metrics" description="User signups will appear here." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={userGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="users" name="Registered Users" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-base font-bold text-[#0F172A]">Category Ticket Share</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryDistribution} dataKey="tickets_sold" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {categoryDistribution.map((entry, idx) => (
                    <Cell key={entry.name} fill={entry.color || COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-display text-base font-bold text-[#0F172A]">Events by Lifecycle Status</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Events" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
