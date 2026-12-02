import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight, MapPin, Ticket } from 'lucide-react';
import { api } from '../../services/api';
import PageTransition from '../../components/effects/PageTransition';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatEventDate } from '../../utils/format';

export default function AttendeeCalendarPage() {
  const [month, setMonth] = useState(new Date());
  const { data: bookings = [] } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => (await api.get('/bookings/my-bookings')).data.data.bookings,
  });

  const monthStart = startOfMonth(month);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart),
    end: endOfWeek(endOfMonth(month)),
  });

  const eventsForDay = (day) =>
    bookings.filter(
      (b) => b.status !== 'cancelled' && isSameDay(new Date(b.event_start_time), day)
    );

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">Event Calendar</h1>
          <p className="text-sm text-[#64748B]">
            Monthly view of all your booked events and upcoming check-ins.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonth((m) => subMonths(m, 1))}
            className="rounded-xl border border-purple-200 bg-white p-2 text-[#6D28D9] hover:bg-purple-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] text-center font-display text-base font-bold text-[#0F172A]">
            {format(month, 'MMMM yyyy')}
          </span>
          <button
            type="button"
            onClick={() => setMonth((m) => addMonths(m, 1))}
            className="rounded-xl border border-purple-200 bg-white p-2 text-[#6D28D9] hover:bg-purple-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="rounded-[20px] border border-purple-100 bg-white p-4 shadow-sm sm:p-6">
        <div className="grid grid-cols-7 gap-2 border-b border-purple-50 pb-3 text-center text-xs font-bold text-[#64748B]">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-7 gap-2">
          {days.map((day) => {
            const items = eventsForDay(day);
            const inMonth = isSameMonth(day, monthStart);
            return (
              <div
                key={day.toISOString()}
                className={`min-h-[82px] rounded-2xl border p-2 ${
                  inMonth
                    ? 'border-purple-100 bg-[#FAF8FF]/60'
                    : 'border-transparent bg-slate-50/40 text-slate-300'
                }`}
              >
                <span className="text-xs font-bold">{format(day, 'd')}</span>
                <div className="mt-1 space-y-1">
                  {items.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.event_slug || ev.event_id}`}
                      className="block truncate rounded-lg bg-[#7C3AED] px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-[#6D28D9]"
                    >
                      {ev.event_title}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {bookings.length > 0 && (
        <div className="rounded-[20px] border border-purple-100 bg-white p-6 shadow-sm">
          <h2 className="font-display text-base font-bold text-[#0F172A]">Scheduled Reservations</h2>
          <div className="mt-4 space-y-3">
            {bookings
              .filter((b) => b.status !== 'cancelled')
              .map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF8FF] p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-[#0F172A]">{b.event_title}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[#64748B]">
                      <MapPin className="h-3.5 w-3.5 text-[#7C3AED]" />
                      {formatEventDate(b.event_start_time)} &bull; {b.event_venue}, {b.event_city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={b.status} />
                    <Link to="/attendee/tickets" className="inline-flex items-center gap-1 font-semibold text-[#7C3AED] hover:underline">
                      <Ticket className="h-3.5 w-3.5" /> Pass
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
