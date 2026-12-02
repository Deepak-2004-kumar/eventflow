import { Ticket, CalendarCheck, Smile, Star } from 'lucide-react';
import AnimatedCounter from '../effects/AnimatedCounter';

export default function Statistics({ stats }) {
  const ticketsCount = stats?.tickets_booked ?? 0;
  const eventsCount = stats?.total_events ?? 0;
  const attendeesCount = Math.max(stats?.confirmed_attendees ?? 0, ticketsCount);
  const avgRating = stats?.avg_rating ?? 5.0;

  const items = [
    {
      label: 'Tickets Booked',
      value: ticketsCount,
      suffix: '+',
      icon: Ticket,
      color: 'from-[#7C3AED] to-[#EC4899]',
    },
    {
      label: 'Events Hosted',
      value: eventsCount,
      suffix: '+',
      icon: CalendarCheck,
      color: 'from-[#06B6D4] to-[#7C3AED]',
    },
    {
      label: 'Happy Customers',
      value: attendeesCount,
      suffix: '+',
      icon: Smile,
      color: 'from-[#EC4899] to-[#A855F7]',
    },
    {
      label: 'User Rating',
      value: avgRating,
      decimals: 1,
      suffix: '/5',
      icon: Star,
      color: 'from-[#F59E0B] to-[#EC4899]',
    },
  ];

  return (
    <section className="relative bg-[#07051A] py-14 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-purple-500/25 bg-[#0B0A27]/80 p-5 backdrop-blur-md transition hover:border-purple-400/50"
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${item.color} text-white`}
                >
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                    <AnimatedCounter
                      value={item.value}
                      decimals={item.decimals || 0}
                      suffix={item.suffix}
                    />
                  </p>
                  <p className="text-xs font-medium text-slate-300">{item.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
