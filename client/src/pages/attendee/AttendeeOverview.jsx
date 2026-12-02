import { useMemo, useState } from 'react';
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
import {
  Calendar as CalendarIcon,
  Ticket,
  Clock,
  CheckCircle2,
  MapPin,
  Bell,
  ChevronLeft,
  ChevronRight,
  Compass,
  ArrowRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { api } from '../../services/api';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import PageTransition from '../../components/effects/PageTransition';
import AnimatedCounter from '../../components/effects/AnimatedCounter';
import { formatEventDate, formatMoney, formatRelativeTime } from '../../utils/format';

export default function AttendeeOverview() {
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);

  const { data: bookings = [] } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: async () => (await api.get('/bookings/my-bookings')).data.data.bookings,
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: async () => (await api.get('/tickets/my-tickets')).data.data.tickets,
  });

  const { data: notificationsData } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
  });

  const now = new Date();
  const upcomingBookings = bookings.filter(
    (b) => b.status === 'confirmed' && new Date(b.event_start_time) >= now
  );
  const pastBookings = bookings.filter((b) => new Date(b.event_start_time) < now);
  const activeTickets = tickets.filter((t) => t.status !== 'cancelled');
  const checkedInTickets = activeTickets.filter((t) => t.status === 'checked_in');
  const usagePct =
    activeTickets.length > 0 ? Math.round((checkedInTickets.length / activeTickets.length) * 100) : 0;

  const activities = notificationsData?.notifications || [];

  // Calendar grid generation
  const monthStart = startOfMonth(calendarMonth);
  const monthEnd = endOfMonth(calendarMonth);
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart),
    end: endOfWeek(monthEnd),
  });

  const bookedDateBookings = (day) =>
    bookings.filter(
      (b) => b.status !== 'cancelled' && isSameDay(new Date(b.event_start_time), day)
    );

  // Weekly Booking Activity BarChart data from real bookings
  const weeklyActivity = useMemo(() => {
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const map = new Map(dayLabels.map((d) => [d, 0]));
    for (const b of bookings) {
      const lbl = format(new Date(b.created_at), 'EEE');
      if (map.has(lbl)) map.set(lbl, map.get(lbl) + (b.ticket_count || 1));
    }
    return dayLabels.map((day) => ({ day, tickets: map.get(day) }));
  }, [bookings]);

  const circularUsageData = [
    { name: 'Used / Attended', value: Math.max(0, checkedInTickets.length) },
    { name: 'Upcoming Valid', value: Math.max(0, activeTickets.length - checkedInTickets.length) },
  ];

  const dayEvents = selectedDay ? bookedDateBookings(selectedDay) : [];

  return (
    <PageTransition className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
            Events Overview
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Track your upcoming schedule, digital passes, and booking activity.
          </p>
        </div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:brightness-110"
        >
          <Compass className="h-4 w-4" /> Explore Events
        </Link>
      </div>

      {/* 4 Light Lavender Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Bookings', val: bookings.length, icon: CalendarIcon },
          { label: 'Upcoming Events', val: upcomingBookings.length, icon: Clock },
          { label: 'Tickets Purchased', val: activeTickets.length, icon: Ticket },
          { label: 'Attended Events', val: pastBookings.length, icon: CheckCircle2 },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-[20px] border border-purple-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">{s.label}</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3EFFE] text-[#7C3AED]">
                <s.icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-display text-3xl font-extrabold text-[#0F172A]">
              <AnimatedCounter value={s.val} />
            </p>
          </div>
        ))}
      </div>

      {/* Main Split: Left (Upcoming Events + Today's Activities) | Right (Interactive Calendar + Circular Chart) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column */}
        <div className="space-y-6 lg:col-span-7">
          {/* Upcoming Events Panel */}
          <div className="rounded-[20px] border border-purple-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-purple-50 pb-4">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Upcoming Events</h2>
              <Link to="/attendee/tickets" className="text-xs font-semibold text-[#7C3AED] hover:underline">
                View QR Passes &rarr;
              </Link>
            </div>

            {upcomingBookings.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No upcoming events booked"
                  description="Find concerts, conferences, and workshops near you."
                  action={<Link to="/explore" className="btn-primary">Explore Events</Link>}
                />
              </div>
            ) : (
              <div className="mt-4 space-y-3.5">
                {upcomingBookings.slice(0, 4).map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-purple-100/80 bg-[#FAF8FF] p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3.5">
                      <img
                        src={
                          b.event_banner ||
                          'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=240&q=80'
                        }
                        alt={b.event_title}
                        className="h-16 w-20 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={b.status} />
                        </div>
                        <h3 className="mt-1 truncate font-display text-sm font-bold text-[#0F172A]">
                          {b.event_title}
                        </h3>
                        <p className="text-xs text-[#64748B]">
                          {formatEventDate(b.event_start_time, 'MMM d, yyyy • h:mm a')}
                        </p>
                        <p className="flex items-center gap-1 text-xs text-[#64748B]">
                          <MapPin className="h-3 w-3 text-[#7C3AED]" />
                          {b.event_venue}, {b.event_city}
                        </p>
                      </div>
                    </div>

                    <Link
                      to={`/events/${b.event_slug || b.event_id}`}
                      className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#6D28D9] shadow-sm ring-1 ring-purple-200 transition hover:bg-[#7C3AED] hover:text-white"
                    >
                      View Details <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Today's Activities */}
          <div className="rounded-[20px] border border-purple-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-purple-50 pb-4">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Today&apos;s Activities</h2>
              <Link to="/attendee/notifications" className="text-xs font-semibold text-[#7C3AED] hover:underline">
                All alerts
              </Link>
            </div>
            {activities.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#64748B]">
                No new reminders or ticket notifications today.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {activities.slice(0, 4).map((act) => (
                  <div key={act.id} className="flex items-start gap-3 rounded-xl bg-[#FAF8FF] p-3 text-xs">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EDE9FE] text-[#7C3AED]">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#0F172A]">{act.title}</p>
                      <p className="text-[#64748B]">{act.message}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">
                      {formatRelativeTime(act.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Interactive Event Calendar + Booked Tickets Circular Progress */}
        <div className="space-y-6 lg:col-span-5">
          {/* Interactive Calendar */}
          <div className="rounded-[20px] border border-purple-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                {format(calendarMonth, 'MMMM yyyy')}
              </h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setCalendarMonth((m) => subMonths(m, 1))}
                  aria-label="Previous month"
                  className="rounded-lg border border-purple-100 p-1.5 text-[#6D28D9] hover:bg-[#F3EFFE]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarMonth((m) => addMonths(m, 1))}
                  aria-label="Next month"
                  className="rounded-lg border border-purple-100 p-1.5 text-[#6D28D9] hover:bg-[#F3EFFE]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#64748B]">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
              {days.map((day) => {
                const inMonth = isSameMonth(day, monthStart);
                const dayBookings = bookedDateBookings(day);
                const hasEvent = dayBookings.length > 0;
                const isSelected = selectedDay && isSameDay(day, selectedDay);

                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`relative flex h-9 items-center justify-center rounded-xl font-medium transition ${
                      !inMonth ? 'text-slate-300' : 'text-[#0F172A]'
                    } ${
                      hasEvent
                        ? 'bg-[#7C3AED] font-bold text-white shadow-sm'
                        : isSelected
                        ? 'bg-purple-100 text-[#6D28D9]'
                        : 'hover:bg-purple-50'
                    }`}
                  >
                    {format(day, 'd')}
                  </button>
                );
              })}
            </div>

            {selectedDay && (
              <div className="mt-4 rounded-xl border border-purple-100 bg-[#FAF8FF] p-3 text-xs">
                <p className="font-bold text-[#6D28D9]">
                  {format(selectedDay, 'MMM d, yyyy')}
                </p>
                {dayEvents.length === 0 ? (
                  <p className="mt-0.5 text-[#64748B]">No booked events on this date.</p>
                ) : (
                  dayEvents.map((ev) => (
                    <p key={ev.id} className="mt-1 font-semibold text-[#0F172A]">
                      &bull; {ev.event_title} ({ev.event_city})
                    </p>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Booked Tickets Circular Progress Chart */}
          <div className="rounded-[20px] border border-purple-100 bg-white p-6 shadow-sm">
            <h2 className="font-display text-base font-bold text-[#0F172A]">Booked Tickets Usage</h2>
            <p className="text-xs text-[#64748B]">
              {checkedInTickets.length} attended out of {activeTickets.length} valid tickets
            </p>
            <div className="relative mt-4 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={
                      activeTickets.length > 0
                        ? circularUsageData
                        : [{ name: 'No Tickets', value: 1 }]
                    }
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={76}
                    startAngle={90}
                    endAngle={-270}
                  >
                    <Cell fill="#7C3AED" />
                    <Cell fill="#EDE9FE" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-extrabold text-[#6D28D9]">
                  {usagePct}%
                </span>
                <span className="text-[11px] font-medium text-[#64748B]">Attended</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Weekly Booking Activity Chart + Recent Booking History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-[20px] border border-purple-100 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Weekly Booking Activity
          </h2>
          <p className="text-xs text-[#64748B]">Tickets booked across days of the week</p>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E8FF" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="tickets" name="Tickets" fill="#7C3AED" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[20px] border border-purple-100 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between border-b border-purple-50 pb-4">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Recent Booking History
            </h2>
            <Link to="/attendee/bookings" className="text-xs font-semibold text-[#7C3AED] hover:underline">
              See all
            </Link>
          </div>
          {bookings.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#64748B]">No booking history yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-purple-50">
              {bookings.slice(0, 5).map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-bold text-[#0F172A]">{b.event_title}</p>
                    <p className="text-[#64748B]">
                      Ref: <span className="font-mono font-semibold">{b.booking_reference}</span> &bull; {b.ticket_count} ticket(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#0F172A]">
                      {Number(b.total_amount) === 0 ? 'Free' : formatMoney(b.total_amount)}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
