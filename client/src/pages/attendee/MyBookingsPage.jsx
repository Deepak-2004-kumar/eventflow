import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Calendar, Ticket, XCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { formatEventDate, formatMoney } from '../../utils/format';

export default function MyBookingsPage() {
  const [tab, setTab] = useState('upcoming');
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => (await api.get('/bookings/my-bookings')).data.data.bookings,
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => api.post(`/bookings/${id}/cancel`),
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['my-tickets'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const now = new Date();
  const filtered = bookings.filter((b) => {
    if (tab === 'upcoming') return b.status !== 'cancelled' && new Date(b.event_start_time) >= now;
    if (tab === 'past') return new Date(b.event_start_time) < now;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-950">My Bookings</h1>
          <p className="text-sm text-slate-500">Track reservations, payment status, and cancellations.</p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {[
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'past', label: 'Past' },
            { id: 'all', label: 'All History' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="card h-48 animate-pulse bg-slate-100" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={`No ${tab} bookings`}
          description="Your event reservations will appear here."
          action={
            <Link to="/events" className="btn-primary">
              Browse Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <div key={b.id} className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <img
                  src={
                    b.event_banner ||
                    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=400&q=80'
                  }
                  alt={b.event_title}
                  className="hidden h-20 w-28 rounded-xl object-cover sm:block"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={b.status} />
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {b.booking_reference}
                    </span>
                  </div>
                  <Link
                    to={`/events/${b.event_slug || b.event_id}`}
                    className="mt-1 block font-display text-lg font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {b.event_title}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatEventDate(b.event_start_time)} &bull; {b.event_venue}, {b.event_city}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-700">
                    {b.ticket_count} Ticket(s) &bull;{' '}
                    {Number(b.total_amount) === 0 ? 'Free' : formatMoney(b.total_amount)} ({b.payment_status})
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {b.status === 'confirmed' && (
                  <Link to="/dashboard/tickets" className="btn-secondary px-3.5 py-2 text-xs">
                    <Ticket className="h-3.5 w-3.5" /> View QR Tickets
                  </Link>
                )}
                {b.status !== 'cancelled' && new Date(b.event_start_time) > now && (
                  <button
                    type="button"
                    disabled={cancelMutation.isPending}
                    onClick={() => {
                      if (window.confirm(`Cancel booking ${b.booking_reference}?`)) {
                        cancelMutation.mutate(b.id);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
