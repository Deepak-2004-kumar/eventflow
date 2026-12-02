import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, CheckCircle2, Users } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import { formatEventDate } from '../../utils/format';

export default function OrganizerAttendeesPage() {
  const [eventId, setEventId] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: events = [] } = useQuery({
    queryKey: ['organizer-events'],
    queryFn: async () => (await api.get('/organizer/events')).data.data.events,
  });

  const { data: attendees = [], isLoading } = useQuery({
    queryKey: ['organizer-attendees', eventId, status, search],
    queryFn: async () =>
      (
        await api.get('/organizer/attendees', {
          params: {
            ...(eventId ? { eventId } : {}),
            ...(status ? { status } : {}),
            ...(search ? { search } : {}),
          },
        })
      ).data.data.attendees,
  });

  const checkInMutation = useMutation({
    mutationFn: (ticketCode) =>
      api.post('/organizer/check-in', {
        qr_payload: ticketCode,
        scan_method: 'manual_code',
        gate: 'Organizer Roster',
      }),
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['organizer-attendees'] });
      queryClient.invalidateQueries({ queryKey: ['organizer-dashboard'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-950">Attendees & Check-Ins</h1>
        <p className="text-sm text-slate-500">
          Inspect ticket holders across your events and manage door check-ins.
        </p>
      </div>

      <div className="card grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email, ticket code..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="input-field"
        >
          <option value="">All My Events</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="input-field"
        >
          <option value="">All Ticket Statuses</option>
          <option value="valid">Ready (Not Checked In)</option>
          <option value="checked_in">Checked In</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {isLoading ? (
        <div className="card h-56 animate-pulse bg-slate-100" />
      ) : attendees.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching attendees"
          description="Ticket holders will appear here as bookings are confirmed."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5">Attendee</th>
                  <th className="px-4 py-3.5">Event & Tier</th>
                  <th className="px-4 py-3.5">Ticket Code</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {attendees.map((a) => (
                  <tr key={a.ticket_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">{a.holder_name}</p>
                      <p className="text-xs text-slate-500">{a.holder_email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">{a.event_title}</p>
                      <p className="text-xs text-slate-500">
                        {a.ticket_type_name} &bull; {a.booking_reference}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {a.ticket_code}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={a.ticket_status} />
                      {a.checked_in_at && (
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatEventDate(a.checked_in_at, 'MMM d, h:mm a')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {a.ticket_status === 'valid' && (
                        <button
                          type="button"
                          disabled={checkInMutation.isPending}
                          onClick={() => checkInMutation.mutate(a.ticket_code)}
                          className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Check In
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
