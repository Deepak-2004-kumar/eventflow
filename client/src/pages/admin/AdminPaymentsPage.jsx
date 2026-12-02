import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CreditCard, Search } from 'lucide-react';
import { api } from '../../services/api';
import StatusBadge from '../../components/ui/StatusBadge';
import PageTransition from '../../components/effects/PageTransition';
import { formatEventDate, formatMoney } from '../../utils/format';

export default function AdminPaymentsPage() {
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: async () => (await api.get('/admin/bookings')).data.data.bookings,
  });

  const filtered = bookings.filter((b) => {
    if (paymentFilter && b.payment_status !== paymentFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        b.booking_reference?.toLowerCase().includes(q) ||
        b.payment_intent_id?.toLowerCase().includes(q) ||
        b.attendee_email?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <PageTransition className="space-y-6">
      <div className="flex items-center gap-3">
        <CreditCard className="h-6 w-6 text-cyan-400" />
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">Payments Ledger</h1>
          <p className="text-sm text-slate-400">
            Track server-verified payment intents, refunds, and free passes.
          </p>
        </div>
      </div>

      <div className="card grid gap-3 p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, intent ID, email..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="input-field"
        >
          <option value="">All Payment States</option>
          <option value="paid">Paid</option>
          <option value="free">Free</option>
          <option value="unpaid">Unpaid</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {isLoading ? (
        <div className="card h-56 animate-pulse" />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-cyan-500/10 text-left text-xs">
              <thead className="bg-white/5 font-bold uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Reference / Intent</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Provider</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Payment Status</th>
                  <th className="px-5 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10">
                {filtered.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3.5 font-mono">
                      <p className="font-bold text-white">{b.booking_reference}</p>
                      <p className="text-[11px] text-cyan-300">{b.payment_intent_id || 'free-tier'}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">{b.attendee_email}</td>
                    <td className="px-5 py-3.5 uppercase text-slate-400">{b.payment_provider || 'free'}</td>
                    <td className="px-5 py-3.5 font-bold text-white">{formatMoney(b.total_amount)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.payment_status} />
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{formatEventDate(b.created_at, 'MMM d, yyyy')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </PageTransition>
  );
}
