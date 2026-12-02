import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { PlusCircle, Edit, Trash2, Eye, Send, PauseCircle, CheckCircle2 } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { formatEventDate, formatMoney } from '../../utils/format';

export default function OrganizerEventsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['organizer-events'],
    queryFn: async () => (await api.get('/organizer/events')).data.data.events,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/organizer/events/${id}/status`, { status }),
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['organizer-events'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/events/${id}`),
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['organizer-events'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-950">Manage Events</h1>
          <p className="text-sm text-slate-500">
            Create, edit, publish, unpublish, or cancel your events and ticket tiers.
          </p>
        </div>
        <Link to="/organizer/events/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" /> New Event
        </Link>
      </div>

      {isLoading ? (
        <div className="card h-56 animate-pulse bg-slate-100" />
      ) : events.length === 0 ? (
        <EmptyState
          title="You have not created any events"
          description="Set up your first event with multiple ticket types and QR passes."
          action={
            <Link to="/organizer/events/new" className="btn-primary">
              Create Your First Event
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {events.map((ev) => (
            <div key={ev.id} className="card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <img
                  src={
                    ev.banner_url ||
                    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=400&q=80'
                  }
                  alt={ev.title}
                  className="hidden h-20 w-28 rounded-xl object-cover sm:block"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={ev.status} />
                    {ev.category_name && (
                      <span className="text-xs font-semibold text-indigo-600">{ev.category_name}</span>
                    )}
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold text-slate-900">{ev.title}</h3>
                  <p className="text-xs text-slate-500">
                    {formatEventDate(ev.start_time)} &bull; {ev.venue}, {ev.city}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
                    <span>Sold: {ev.tickets_sold} / {ev.total_capacity}</span>
                    <span>Checked-In: {ev.checked_in_count}</span>
                    <span>Revenue: {formatMoney(ev.revenue)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ev.status === 'published' && (
                  <>
                    <Link to={`/events/${ev.slug || ev.id}`} className="btn-secondary px-3 py-1.5 text-xs">
                      <Eye className="h-3.5 w-3.5" /> Public Page
                    </Link>
                    <button
                      type="button"
                      onClick={() => statusMutation.mutate({ id: ev.id, status: 'draft' })}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <PauseCircle className="h-3.5 w-3.5" /> Unpublish
                    </button>
                  </>
                )}

                {ev.status === 'draft' && (
                  <button
                    type="button"
                    onClick={() =>
                      statusMutation.mutate({
                        id: ev.id,
                        status: ev.approved_at ? 'published' : 'pending_approval',
                      })
                    }
                    className="btn-primary px-3 py-1.5 text-xs"
                  >
                    {ev.approved_at ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Republish
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" /> Submit for Approval
                      </>
                    )}
                  </button>
                )}

                <Link to={`/organizer/events/${ev.id}/edit`} className="btn-secondary px-3 py-1.5 text-xs">
                  <Edit className="h-3.5 w-3.5" /> Edit
                </Link>

                {ev.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete or cancel "${ev.title}"?`)) {
                        deleteMutation.mutate(ev.id);
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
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
