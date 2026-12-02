import { useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  MapPin,
  Heart,
  ShieldCheck,
  Ticket,
  Minus,
  Plus,
  CreditCard,
  CheckCircle2,
  Star,
  Globe,
  UserCheck,
  Sparkles,
  QrCode,
  Clock,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatEventDate, formatMoney } from '../../utils/format';
import EventCard from '../../components/events/EventCard';
import AnimatedPage from '../../components/ui/AnimatedPage';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [quantities, setQuantities] = useState({});
  const [attendeeName, setAttendeeName] = useState('');
  const [attendeeEmail, setAttendeeEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [checkoutModal, setCheckoutModal] = useState(null);
  const [cardLast4, setCardLast4] = useState('4242');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const { data: event, isLoading, error } = useQuery({
    queryKey: ['event-detail', id],
    queryFn: async () => (await api.get(`/events/${id}`)).data.data.event,
  });

  const { data: similarData = [] } = useQuery({
    queryKey: ['similar-events', event?.category_slug, event?.id],
    queryFn: async () => {
      const res = await api.get('/events', {
        params: { category: event.category_slug, limit: 4 },
      });
      return (res.data.data.events || []).filter((e) => e.id !== event.id).slice(0, 3);
    },
    enabled: Boolean(event?.category_slug),
  });

  const favMutation = useMutation({
    mutationFn: () => api.post(`/events/${event.id}/favorite`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event-detail', id] }),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const bookingMutation = useMutation({
    mutationFn: (payload) => api.post('/bookings', payload),
    onSuccess: (res) => {
      const { booking, paymentIntent } = res.data.data;
      queryClient.invalidateQueries({ queryKey: ['event-detail', id] });
      if (booking.status === 'confirmed') {
        toast.success('Booking confirmed! Your digital QR tickets are ready.');
        navigate('/attendee/tickets');
      } else if (paymentIntent) {
        setCheckoutModal({ booking, paymentIntent });
      }
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const confirmPaymentMutation = useMutation({
    mutationFn: ({ bookingId, payload }) => api.post(`/bookings/${bookingId}/confirm-payment`, payload),
    onSuccess: () => {
      setCheckoutModal(null);
      toast.success('Payment verified! Digital QR tickets issued.');
      queryClient.invalidateQueries({ queryKey: ['event-detail', id] });
      navigate('/attendee/tickets');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const reviewMutation = useMutation({
    mutationFn: (payload) => api.post(`/events/${event.id}/reviews`, payload),
    onSuccess: () => {
      toast.success('Thank you for your review!');
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['event-detail', id] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const selectedItems = useMemo(() => {
    if (!event?.ticket_types) return [];
    return event.ticket_types
      .filter((tt) => (quantities[tt.id] || 0) > 0)
      .map((tt) => ({
        ...tt,
        quantity: quantities[tt.id],
        subtotal: Number(tt.price) * quantities[tt.id],
      }));
  }, [event, quantities]);

  const totalAmount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.subtotal, 0),
    [selectedItems]
  );

  const totalCount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const adjustQty = (tt, delta) => {
    setQuantities((prev) => {
      const current = prev[tt.id] || 0;
      const maxAllowed = Math.min(tt.max_per_order, tt.quantity_available);
      const next = Math.max(0, Math.min(maxAllowed, current + delta));
      return { ...prev, [tt.id]: next };
    });
  };

  const handleBookSubmit = (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info('Please sign in to complete your ticket booking.');
      navigate('/login');
      return;
    }
    if (selectedItems.length === 0) {
      toast.error('Select at least one ticket to continue.');
      return;
    }

    const idempotencyKey = `${user.id}-${event.id}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    bookingMutation.mutate({
      event_id: event.id,
      items: selectedItems.map((item) => ({
        ticket_type_id: item.id,
        quantity: item.quantity,
      })),
      attendee_name: attendeeName || user.full_name,
      attendee_email: attendeeEmail || user.email,
      notes: notes || null,
      idempotency_key: idempotencyKey,
    });
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-80 animate-pulse rounded-[20px] bg-slate-200" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F172A]">Event not found</h1>
        <p className="mt-2 text-sm text-[#64748B]">
          This event may have been removed or is not yet published.
        </p>
        <Link to="/events" className="btn-primary mt-6">
          Browse Published Events
        </Link>
      </div>
    );
  }

  return (
    <AnimatedPage className="mx-auto max-w-7xl px-4 pb-12 pt-24 sm:px-6 lg:px-8">
      {/* Large Event Cover Image */}
      <div className="relative h-64 overflow-hidden rounded-[22px] bg-[#0F172A] shadow-card sm:h-96">
        <img
          src={
            event.banner_url ||
            'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80'
          }
          alt={event.title}
          className="h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

        <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl text-white">
            <div className="flex flex-wrap items-center gap-2">
              {event.category_name && (
                <span className="rounded-full bg-[#6366F1] px-3 py-1 text-xs font-semibold text-white">
                  {event.category_name}
                </span>
              )}
              {event.is_online && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                  <Globe className="h-3.5 w-3.5" /> Hybrid / Online
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-4xl">{event.title}</h1>
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => favMutation.mutate()}
              className={`inline-flex items-center gap-2 rounded-[14px] px-4 py-2.5 text-sm font-semibold backdrop-blur transition ${
                event.is_favorited
                  ? 'bg-rose-500 text-white'
                  : 'bg-white/95 text-[#0F172A] hover:bg-white'
              }`}
            >
              <Heart className={`h-4 w-4 ${event.is_favorited ? 'fill-current' : ''}`} />
              {event.is_favorited ? 'Saved' : 'Save Event'}
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Left Details */}
        <div className="space-y-6 lg:col-span-7">
          <div className="card grid gap-4 p-6 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#6366F1]">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Date & Time
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                  {formatEventDate(event.start_time)}
                </p>
                <p className="text-xs text-[#64748B]">Ends {formatEventDate(event.end_time)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-[#8B5CF6]">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Venue & Location
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#0F172A]">{event.venue}</p>
                <p className="text-xs text-[#64748B]">
                  {[event.address, event.city, event.country].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
          </div>

          {/* Organizer Profile */}
          <div className="card flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] font-display text-lg font-bold text-white">
                {(event.organizer_org || event.organizer_name)?.charAt(0)}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6366F1]">
                  Verified Organizer
                </p>
                <p className="font-display text-base font-bold text-[#0F172A]">
                  {event.organizer_org || event.organizer_name}
                </p>
                {event.organizer_bio && (
                  <p className="mt-0.5 text-xs text-[#64748B]">{event.organizer_bio}</p>
                )}
              </div>
            </div>
            <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:inline-flex">
              Verified Host
            </span>
          </div>

          {/* Event Highlights */}
          <div className="card p-6">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">Event Highlights</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <QrCode className="h-4 w-4 text-[#6366F1]" />
                <p className="mt-2 text-xs font-bold text-[#0F172A]">Instant Digital Pass</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Cryptographic QR ticket delivered immediately
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <Clock className="h-4 w-4 text-[#8B5CF6]" />
                <p className="mt-2 text-xs font-bold text-[#0F172A]">Express Check-In</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Fast mobile gate scanning on arrival
                </p>
              </div>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                <p className="mt-2 text-xs font-bold text-[#0F172A]">Flexible Policy</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">
                  Transparent cancellation & inventory lock
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="card p-6">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">About This Event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#64748B]">
              {event.description}
            </p>
            {event.cancellation_policy && (
              <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#64748B]">
                <strong className="text-[#0F172A]">Cancellation Policy:</strong>{' '}
                {event.cancellation_policy}
              </div>
            )}
          </div>

          {/* Reviews */}
          <div className="card p-6">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">Attendee Reviews</h2>
            {isAuthenticated && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  reviewMutation.mutate({ rating, comment });
                }}
                className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#0F172A]">Your Rating:</span>
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRating(num)}
                      className="text-amber-400"
                    >
                      <Star className={`h-5 w-5 ${num <= rating ? 'fill-current' : 'text-slate-300'}`} />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience..."
                  className="input-field mt-3"
                />
                <button
                  type="submit"
                  disabled={reviewMutation.isPending}
                  className="btn-secondary mt-2 py-1.5 text-xs"
                >
                  Submit Review
                </button>
              </form>
            )}

            <div className="mt-5 space-y-4">
              {(event.reviews || []).length === 0 ? (
                <p className="text-sm text-[#64748B]">No reviews yet.</p>
              ) : (
                event.reviews.map((r) => (
                  <div key={r.id} className="border-b border-[#E2E8F0] pb-4 last:border-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#0F172A]">{r.reviewer_name}</span>
                      <div className="flex gap-0.5 text-amber-400">
                        {[...Array(r.rating)].map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    {r.comment && <p className="mt-1 text-sm text-[#64748B]">{r.comment}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Sticky Ticket Booking Card */}
        <div className="lg:col-span-5">
          <div className="card sticky top-24 p-6">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-2">
                <Ticket className="h-5 w-5 text-[#6366F1]" />
                <h2 className="font-display text-xl font-bold text-[#0F172A]">Select Tickets</h2>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <ShieldCheck className="h-4 w-4" /> Instant QR
              </span>
            </div>

            <form onSubmit={handleBookSubmit} className="mt-5 space-y-4">
              <div className="space-y-3">
                {(event.ticket_types || []).map((tt) => {
                  const qty = quantities[tt.id] || 0;
                  const soldOut = tt.quantity_available <= 0 || !tt.is_active;

                  return (
                    <div
                      key={tt.id}
                      className={`rounded-[16px] border p-4 transition ${
                        qty > 0
                          ? 'border-[#6366F1] bg-indigo-50/40'
                          : 'border-[#E2E8F0] bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-display text-base font-bold text-[#0F172A]">{tt.name}</p>
                          {tt.description && (
                            <p className="mt-0.5 text-xs text-[#64748B]">{tt.description}</p>
                          )}
                          <p className="mt-1.5 text-xs font-semibold text-[#64748B]">
                            {soldOut
                              ? 'Sold Out'
                              : `${tt.quantity_available} remaining • Max ${tt.max_per_order}/order`}
                          </p>
                        </div>
                        <p className="font-display text-lg font-extrabold text-[#6366F1]">
                          {formatCurrency(tt.price)}
                        </p>
                      </div>

                      {!soldOut && (
                        <div className="mt-3 flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => adjustQty(tt, -1)}
                            disabled={qty === 0}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold text-[#0F172A]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustQty(tt, 1)}
                            disabled={qty >= Math.min(tt.max_per_order, tt.quantity_available)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-[#6366F1] hover:bg-indigo-100 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {totalCount > 0 && (
                <div className="space-y-3 rounded-[16px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    <UserCheck className="h-3.5 w-3.5 text-[#6366F1]" /> Ticket Holder Details
                  </div>
                  <input
                    type="text"
                    required
                    value={attendeeName || user?.full_name || ''}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    placeholder="Attendee Full Name"
                    className="input-field"
                  />
                  <input
                    type="email"
                    required
                    value={attendeeEmail || user?.email || ''}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    placeholder="Ticket Delivery Email"
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional notes"
                    className="input-field"
                  />
                </div>
              )}

              {/* Booking Summary */}
              <div className="rounded-[16px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  Booking Summary
                </p>
                {selectedItems.length === 0 ? (
                  <p className="mt-2 text-xs text-[#64748B]">
                    Select ticket quantities above to see your order total.
                  </p>
                ) : (
                  <div className="mt-2 space-y-1.5 text-xs">
                    {selectedItems.map((item) => (
                      <div key={item.id} className="flex justify-between text-[#0F172A]">
                        <span>
                          {item.quantity}x {item.name}
                        </span>
                        <span className="font-semibold">
                          {item.subtotal === 0 ? 'Free' : formatMoney(item.subtotal)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-[#E2E8F0] pt-2 text-sm font-extrabold text-[#0F172A]">
                      <span>Total ({totalCount})</span>
                      <span>{totalAmount === 0 ? 'Free' : formatMoney(totalAmount)}</span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={bookingMutation.isPending || event.status !== 'published'}
                className="btn-primary w-full py-3.5 text-base"
              >
                {bookingMutation.isPending
                  ? 'Reserving Inventory...'
                  : totalAmount > 0
                  ? `Book Tickets (${formatMoney(totalAmount)})`
                  : 'Book Tickets'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Similar Events */}
      {similarData.length > 0 && (
        <section className="mt-16 border-t border-[#E2E8F0] pt-12">
          <div className="flex items-end justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#6366F1]">
                More Like This
              </span>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-[#0F172A]">
                Similar Events
              </h2>
            </div>
            <Link to="/events" className="text-sm font-semibold text-[#6366F1] hover:underline">
              Explore all &rarr;
            </Link>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similarData.map((sim) => (
              <EventCard key={sim.id} event={sim} />
            ))}
          </div>
        </section>
      )}

      {/* Sandbox Payment Verification Modal */}
      {checkoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-[#6366F1]">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F172A]">
                  Sandbox Payment Checkout
                </h3>
                <p className="text-xs text-[#64748B]">
                  Ref: {checkoutModal.booking.booking_reference}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#F8FAFC] p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Total Due</span>
                <span className="font-display text-lg font-bold text-[#0F172A]">
                  {formatMoney(checkoutModal.booking.total_amount)}
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-[#64748B]">
                Intent: {checkoutModal.paymentIntent.intentId}
              </p>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#0F172A]">
                Test Card Ending Digits (use <code className="font-mono">4242</code> for success,{' '}
                <code className="font-mono">0002</code> to test decline)
              </label>
              <input
                type="text"
                maxLength={4}
                value={cardLast4}
                onChange={(e) => setCardLast4(e.target.value)}
                className="input-field mt-1.5 font-mono"
              />
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setCheckoutModal(null)}
                className="btn-secondary flex-1"
              >
                Pay Later
              </button>
              <button
                type="button"
                disabled={confirmPaymentMutation.isPending}
                onClick={() =>
                  confirmPaymentMutation.mutate({
                    bookingId: checkoutModal.booking.id,
                    payload: {
                      payment_intent_id: checkoutModal.paymentIntent.intentId,
                      client_secret: checkoutModal.paymentIntent.clientSecret,
                      card_last4: cardLast4,
                    },
                  })
                }
                className="btn-primary flex-1"
              >
                <CheckCircle2 className="h-4 w-4" />
                {confirmPaymentMutation.isPending ? 'Verifying...' : 'Confirm Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AnimatedPage>
  );
}
