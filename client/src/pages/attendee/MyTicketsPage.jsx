import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Download, Printer, Ticket, MapPin, Calendar, User } from 'lucide-react';
import { api } from '../../services/api';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';
import PageTransition from '../../components/effects/PageTransition';
import GradientText from '../../components/effects/GradientText';
import { formatEventDate } from '../../utils/format';

export default function MyTicketsPage() {
  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: async () => (await api.get('/tickets/my-tickets')).data.data.tickets,
  });

  const downloadQr = (ticket) => {
    const link = document.createElement('a');
    link.href = ticket.qr_data_url;
    link.download = `${ticket.ticket_code}.png`;
    link.click();
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">
            Digital <GradientText variant="purple-pink">Boarding Passes</GradientText>
          </h1>
          <p className="text-sm text-[#64748B]">
            Gradient-secured QR passes ready for instant entrance verification.
          </p>
        </div>
        {tickets.length > 0 && (
          <button type="button" onClick={() => window.print()} className="btn-secondary">
            <Printer className="h-4 w-4" /> Print Passes
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="card h-72 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No digital tickets yet"
          description="Book an event to generate your gradient digital boarding pass."
          action={
            <Link to="/explore" className="btn-primary">
              Explore Events
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="overflow-hidden rounded-[22px] border border-[#E2E8F0] bg-white shadow-card print:break-inside-avoid"
            >
              {/* Gradient Ticket Header */}
              <div className="relative overflow-hidden bg-gradient-to-r from-[#0F172A] via-[#4F46E5] to-[#EC4899] px-6 py-4 text-white">
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        t.event_banner ||
                        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=200&q=80'
                      }
                      alt={t.event_title}
                      className="h-12 w-12 rounded-xl border border-white/25 object-cover"
                    />
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-200">
                        {t.ticket_type_name}
                      </p>
                      <p className="font-mono text-xs font-bold text-white">{t.ticket_code}</p>
                    </div>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              </div>

              <div className="grid sm:grid-cols-12">
                <div className="space-y-4 p-6 sm:col-span-7">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                      Event Pass
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-extrabold text-[#0F172A]">
                      {t.event_title}
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="text-[11px] font-semibold text-[#64748B]">Attendee</p>
                      <p className="mt-0.5 flex items-center gap-1 font-bold text-[#0F172A]">
                        <User className="h-3.5 w-3.5 text-[#6366F1]" /> {t.holder_name}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-[#64748B]">Booking ID</p>
                      <p className="mt-0.5 font-mono font-bold text-[#0F172A]">
                        {t.booking_reference}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#6366F1]" />
                      {formatEventDate(t.event_start_time)}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#6366F1]" />
                      {t.event_venue}, {t.event_city}
                    </p>
                  </div>

                  {t.status !== 'cancelled' && (
                    <div className="pt-1 no-print">
                      <button
                        type="button"
                        onClick={() => downloadQr(t)}
                        className="btn-primary w-full py-2 text-xs sm:w-auto"
                      >
                        <Download className="h-3.5 w-3.5" /> Download Ticket
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center border-t border-dashed border-[#CBD5E1] bg-gradient-to-b from-[#F8FAFC] to-indigo-50/40 p-5 sm:col-span-5 sm:border-l sm:border-t-0">
                  <div className="rounded-2xl border border-indigo-200/70 bg-white p-3 shadow-sm">
                    <img
                      src={t.qr_data_url}
                      alt={`QR for ${t.ticket_code}`}
                      className={`h-40 w-40 rounded-lg ${
                        t.status === 'cancelled' ? 'opacity-25 grayscale' : ''
                      }`}
                    />
                  </div>
                  <p className="mt-2 font-mono text-[11px] font-semibold text-[#6366F1]">
                    {t.ticket_code}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
