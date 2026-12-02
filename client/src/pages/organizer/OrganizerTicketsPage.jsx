import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Ticket, Edit, PlusCircle } from 'lucide-react';
import { api } from '../../services/api';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import AnimatedPage from '../../components/ui/AnimatedPage';
import { formatCurrency } from '../../utils/format';

export default function OrganizerTicketsPage() {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ['organizer-events'],
    queryFn: async () => (await api.get('/organizer/events')).data.data.events,
  });

  return (
    <AnimatedPage className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">Ticket Management</h1>
          <p className="text-sm text-[#64748B]">
            Monitor ticket tier pricing, quantity caps, and live remaining inventory across your events.
          </p>
        </div>
        <Link to="/organizer/events/new" className="btn-primary">
          <PlusCircle className="h-4 w-4" /> New Event & Tiers
        </Link>
      </div>

      {isLoading ? (
        <div className="card h-56 animate-pulse bg-slate-100" />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No ticket tiers configured"
          description="Create an event to add free or paid ticket categories."
          action={
            <Link to="/organizer/events/new" className="btn-primary">
              Create Event
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          {events.map((ev) => (
            <div key={ev.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
                <div className="flex items-center gap-3">
                  <h2 className="font-display text-base font-bold text-[#0F172A]">{ev.title}</h2>
                  <StatusBadge status={ev.status} />
                </div>
                <Link
                  to={`/organizer/events/${ev.id}/edit`}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Edit className="h-3.5 w-3.5" /> Edit Tiers
                </Link>
              </div>

              <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
                {(ev.ticket_types || []).map((tt) => {
                  const pct =
                    tt.quantity_total > 0
                      ? Math.round((tt.quantity_sold / tt.quantity_total) * 100)
                      : 0;
                  return (
                    <div
                      key={tt.id}
                      className="rounded-[16px] border border-[#E2E8F0] bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-display text-sm font-bold text-[#0F172A]">{tt.name}</p>
                        <span className="font-display text-sm font-extrabold text-[#6366F1]">
                          {formatCurrency(tt.price)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Max {tt.max_per_order} per order
                      </p>
                      <div className="mt-3 flex justify-between text-xs font-semibold text-[#0F172A]">
                        <span>
                          {tt.quantity_sold} / {tt.quantity_total} sold
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#6366F1]"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </AnimatedPage>
  );
}
