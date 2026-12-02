import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle, Star, Search } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatEventDate } from '../../utils/format';

export default function AdminEventsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['admin-events', statusFilter, search],
    queryFn: async () =>
      (
        await api.get('/admin/events', {
          params: {
            ...(statusFilter ? { status: statusFilter } : {}),
            ...(search ? { search } : {}),
          },
        })
      ).data.data.events,
  });

  const moderateMutation = useMutation({
    mutationFn: ({ id, payload }) => api.patch(`/admin/events/${id}/approve`, payload),
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-950">Event Moderation & Approvals</h1>
        <p className="text-sm text-slate-500">
          Review pending event submissions, feature top events, or cancel policy violations.
        </p>
      </div>

      <div className="card grid gap-3 p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search event title, city, organizer..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field"
        >
          <option value="">All Statuses</option>
          <option value="pending_approval">Pending Approval</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {isLoading ? (
        <div className="card h-56 animate-pulse bg-slate-100" />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <div key={ev.id} className="card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={ev.status} />
                  {ev.is_featured && (
                    <span className="badge bg-indigo-600 text-white">Featured</span>
                  )}
                  <span className="text-xs font-semibold text-slate-500">
                    by {ev.organizer_org || ev.organizer_name} ({ev.organizer_email})
                  </span>
                </div>
                <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900">{ev.title}</h3>
                <p className="text-xs text-slate-500">
                  {formatEventDate(ev.start_time)} &bull; {ev.venue}, {ev.city} &bull;{' '}
                  {ev.tickets_sold}/{ev.total_capacity} sold
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ev.status === 'pending_approval' && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        moderateMutation.mutate({ id: ev.id, payload: { status: 'published' } })
                      }
                      className="btn-primary px-3 py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & Publish
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const reason = window.prompt('Rejection reason (optional):') || 'Needs revision';
                        moderateMutation.mutate({
                          id: ev.id,
                          payload: { status: 'draft', rejection_reason: reason },
                        });
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs text-rose-600"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Return to Draft
                    </button>
                  </>
                )}

                {ev.status === 'published' && (
                  <button
                    type="button"
                    onClick={() =>
                      moderateMutation.mutate({
                        id: ev.id,
                        payload: { status: 'published', is_featured: !ev.is_featured },
                      })
                    }
                    className={`btn-secondary px-3 py-1.5 text-xs ${
                      ev.is_featured ? 'border-amber-300 bg-amber-50 text-amber-700' : ''
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${ev.is_featured ? 'fill-current' : ''}`} />
                    {ev.is_featured ? 'Unfeature' : 'Feature'}
                  </button>
                )}

                {ev.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Cancel event "${ev.title}"?`)) {
                        moderateMutation.mutate({
                          id: ev.id,
                          payload: { status: 'cancelled', rejection_reason: 'Moderated by admin' },
                        });
                      }
                    }}
                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Cancel Event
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
