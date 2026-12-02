import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from 'lucide-react';
import { api } from '../../services/api';
import AnimatedPage from '../../components/ui/AnimatedPage';
import { formatMoney } from '../../utils/format';

export default function AdminReportsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await api.get('/admin/dashboard')).data.data,
  });

  const categories = data?.categoryDistribution || [];
  const kpis = data?.kpis || {};

  const exportCsv = () => {
    const header = 'Category,Events Count,Tickets Sold\n';
    const rows = categories
      .map((c) => `"${c.name}",${c.events_count},${c.tickets_sold}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'eventflow-platform-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <div className="h-56 animate-pulse rounded-[18px] bg-slate-200" />;
  }

  return (
    <AnimatedPage className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">Platform Reports</h1>
          <p className="text-sm text-[#64748B]">
            Exportable category performance, ticket volume, and revenue summaries.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} className="btn-secondary">
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn-primary">
            <Printer className="h-4 w-4" /> Print Report
          </button>
        </div>
      </div>

      <div className="card grid gap-4 p-6 sm:grid-cols-3">
        <div>
          <p className="text-xs font-semibold uppercase text-[#64748B]">Gross Platform Volume</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
            {formatMoney(kpis.platform_revenue)}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-[#64748B]">Confirmed Bookings</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
            {kpis.total_bookings || 0}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-[#64748B]">Tickets Issued</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
            {kpis.total_tickets_sold || 0}
          </p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-[#E2E8F0] px-6 py-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Performance by Category
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-bold uppercase text-[#64748B]">
              <tr>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Events</th>
                <th className="px-6 py-3.5">Tickets Sold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {categories.map((c) => (
                <tr key={c.name}>
                  <td className="px-6 py-3.5 font-semibold text-[#0F172A]">{c.name}</td>
                  <td className="px-6 py-3.5 text-[#64748B]">{c.events_count}</td>
                  <td className="px-6 py-3.5 font-bold text-[#6366F1]">{c.tickets_sold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AnimatedPage>
  );
}
