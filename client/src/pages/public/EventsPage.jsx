import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  MapPin,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Ticket,
  Heart,
  Sparkles,
  X,
  ArrowRight,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import EmptyState from '../../components/ui/EmptyState';
import PageTransition from '../../components/effects/PageTransition';
import GradientText from '../../components/effects/GradientText';
import { formatCurrency, formatEventDate } from '../../utils/format';

const QUICK_FILTER_PILLS = [
  { id: 'all', label: 'All Events' },
  { id: 'music-festivals', label: 'Music', type: 'category' },
  { id: 'technology-ai', label: 'Technology', type: 'category' },
  { id: 'business-leadership', label: 'Business', type: 'category' },
  { id: 'sports', label: 'Sports', type: 'category' },
  { id: 'education', label: 'Education', type: 'category' },
  { id: 'design-creative', label: 'Art', type: 'category' },
  { id: 'upcoming', label: 'Upcoming', type: 'sort', value: 'date_asc' },
  { id: 'popular', label: 'Popular', type: 'sort', value: 'popular' },
  { id: 'free', label: 'Free Events', type: 'price', value: 'free' },
];

export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [priceType, setPriceType] = useState(searchParams.get('priceType') || 'all');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'date_asc');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [activePill, setActivePill] = useState(searchParams.get('category') || 'all');
  const [carouselIdx, setCarouselIdx] = useState(0);

  const { data: categoriesData = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/events/categories')).data.data.categories,
  });

  const { data: featuredHeroEvents = [] } = useQuery({
    queryKey: ['explore-hero-featured'],
    queryFn: async () => (await api.get('/events?featured=true&limit=5')).data.data.events,
  });

  const queryParams = {
    ...(search ? { search } : {}),
    ...(category ? { category } : {}),
    ...(city ? { city } : {}),
    ...(priceType !== 'all' ? { priceType } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    sort,
    page,
    limit: 9,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['events-list', queryParams],
    queryFn: async () => (await api.get('/events', { params: queryParams })).data.data,
  });

  const favMutation = useMutation({
    mutationFn: (eventId) => api.post(`/events/${eventId}/favorite`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events-list'] });
      queryClient.invalidateQueries({ queryKey: ['explore-hero-featured'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const handleFavorite = (eventId) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to save favorites.');
      return;
    }
    favMutation.mutate(eventId);
  };

  const applyPill = (pill) => {
    setActivePill(pill.id);
    setPage(1);
    if (pill.id === 'all') {
      setCategory('');
      setPriceType('all');
      setSort('date_asc');
    } else if (pill.type === 'category') {
      setCategory(pill.id);
      setPriceType('all');
    } else if (pill.type === 'sort') {
      setCategory('');
      setSort(pill.value);
    } else if (pill.type === 'price') {
      setCategory('');
      setPriceType(pill.value);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setCity('');
    setPriceType('all');
    setDateFrom('');
    setSort('date_asc');
    setActivePill('all');
    setPage(1);
    setSearchParams({});
  };

  const events = data?.events || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const activeHero =
    featuredHeroEvents.length > 0
      ? featuredHeroEvents[carouselIdx % featuredHeroEvents.length]
      : events[0];

  const calcBookedPct = (ev) => {
    const sold = Number(ev?.tickets_sold || 0);
    const avail = Number(ev?.tickets_available || 0);
    const total = sold + avail;
    return total > 0 ? Math.round((sold / total) * 100) : 0;
  };

  return (
    <PageTransition className="min-h-screen bg-gradient-to-b from-[#07070D] via-[#130826] to-[#090910] pb-16 pt-20 text-white">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Featured Hero Event Carousel */}
        {activeHero && (
          <section className="relative overflow-hidden rounded-[26px] border border-purple-500/30 bg-[#0D091A] shadow-[0_20px_60px_-15px_rgba(236,72,153,0.3)]">
            <div className="relative h-[380px] sm:h-[430px]">
              <img
                src={
                  activeHero.banner_url ||
                  'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80'
                }
                alt={activeHero.title}
                className="h-full w-full object-cover opacity-75"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#07070D] via-[#07070D]/75 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#07070D] via-transparent to-transparent" />

              <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] px-3 py-1 text-xs font-bold text-white">
                      <Sparkles className="h-3.5 w-3.5" /> Featured Event
                    </span>
                    {activeHero.category_name && (
                      <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-pink-200 backdrop-blur">
                        {activeHero.category_name}
                      </span>
                    )}
                  </div>

                  <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight text-white sm:text-5xl">
                    {activeHero.title}
                  </h1>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-300 sm:text-sm">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#EC4899]" />
                      {formatEventDate(activeHero.start_time)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#8B5CF6]" />
                      {activeHero.venue}, {activeHero.city}
                    </span>
                  </div>

                  {/* Ticket Availability & Booking Percentage */}
                  <div className="mt-5 max-w-md rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">
                        {activeHero.tickets_available ?? 0} tickets available
                      </span>
                      <span className="text-pink-300">{calcBookedPct(activeHero)}% Booked</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#EC4899]"
                        style={{ width: `${Math.min(100, calcBookedPct(activeHero))}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/events/${activeHero.slug || activeHero.id}`}
                      className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] px-6 py-3 text-sm font-bold text-white shadow-glow transition hover:brightness-110"
                    >
                      <Ticket className="h-4 w-4" /> Get Tickets
                    </Link>

                    {featuredHeroEvents.length > 1 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCarouselIdx(
                              (i) => (i - 1 + featuredHeroEvents.length) % featuredHeroEvents.length
                            )
                          }
                          aria-label="Previous featured event"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur hover:bg-white/20"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCarouselIdx((i) => (i + 1) % featuredHeroEvents.length)
                          }
                          aria-label="Next featured event"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur hover:bg-white/20"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Heading + Search Bar */}
        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                Discover <GradientText variant="purple-pink">Live Events</GradientText>
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Browse concerts, tech summits, sports, and curated gatherings.
              </p>
            </div>
            <span className="text-xs font-semibold text-pink-300">
              {pagination.total} live events found
            </span>
          </div>

          {/* Search Inputs */}
          <div className="mt-5 grid gap-3 rounded-2xl border border-purple-500/25 bg-[#110B22]/90 p-4 sm:grid-cols-12">
            <div className="relative sm:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-purple-300" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Event name or artist..."
                className="w-full rounded-xl border border-purple-500/25 bg-[#07070D] py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-pink-400 focus:outline-none"
              />
            </div>
            <div className="relative sm:col-span-3">
              <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-purple-300" />
              <input
                type="text"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setPage(1);
                }}
                placeholder="Location (e.g. Austin)"
                className="w-full rounded-xl border border-purple-500/25 bg-[#07070D] py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-pink-400 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                aria-label="Date filter"
                className="w-full rounded-xl border border-purple-500/25 bg-[#07070D] px-3 py-2.5 text-sm text-white focus:border-pink-400 focus:outline-none [color-scheme:dark]"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setActivePill(e.target.value || 'all');
                  setPage(1);
                }}
                aria-label="Category filter"
                className="w-full rounded-xl border border-purple-500/25 bg-[#07070D] px-3 py-2.5 text-sm text-white focus:border-pink-400 focus:outline-none"
              >
                <option value="">All Categories</option>
                {categoriesData.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {QUICK_FILTER_PILLS.map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => applyPill(pill)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activePill === pill.id
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] text-white shadow-glow'
                    : 'border border-purple-500/25 bg-white/5 text-slate-300 hover:border-pink-400/50 hover:text-white'
                }`}
              >
                {pill.label}
              </button>
            ))}

            {(search || category || city || priceType !== 'all' || dateFrom) && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300"
              >
                <X className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        </section>

        {/* Three-Column Event Cards */}
        {isLoading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-96 animate-pulse rounded-[22px] bg-[#160B2E]" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-[22px] border border-purple-500/25 bg-[#110B22] px-6 py-12 text-center">
            <Sparkles className="mx-auto h-10 w-10 text-purple-400" />
            <h3 className="mt-3 font-display text-lg font-bold text-white">
              No matching events found
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              There are currently no published events matching your selected category or filters.
            </p>
            <button type="button" onClick={clearFilters} className="btn-primary mt-5">
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((ev) => {
                const bookedPct = calcBookedPct(ev);
                const minPrice = Number(ev.min_price ?? 0);

                return (
                  <article
                    key={ev.id}
                    className="group flex flex-col overflow-hidden rounded-[22px] border border-purple-500/25 bg-[#110B22] shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:border-pink-500/50 hover:shadow-[0_14px_38px_-10px_rgba(236,72,153,0.35)]"
                  >
                    <div className="relative h-52 overflow-hidden">
                      <img
                        src={
                          ev.banner_url ||
                          'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1000&q=80'
                        }
                        alt={ev.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#110B22] via-transparent to-transparent" />

                      <span className="absolute left-3.5 top-3.5 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] px-3 py-1 text-[11px] font-bold text-white">
                        {ev.category_name || 'Live Event'}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleFavorite(ev.id)}
                        aria-label="Toggle favorite"
                        className={`absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition ${
                          ev.is_favorited
                            ? 'bg-[#EC4899] text-white'
                            : 'bg-black/50 text-white hover:bg-[#EC4899]'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${ev.is_favorited ? 'fill-current' : ''}`} />
                      </button>

                      <span className="absolute bottom-3 right-3.5 rounded-xl bg-black/75 px-3 py-1 font-display text-sm font-extrabold text-pink-300 backdrop-blur">
                        {minPrice === 0 ? 'Free' : formatCurrency(minPrice)}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs font-semibold text-purple-300">
                        {ev.organizer_org || ev.organizer_name}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-extrabold text-white line-clamp-2">
                        {ev.title}
                      </h3>

                      <div className="mt-3 space-y-1 text-xs text-slate-300">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#EC4899]" />
                          {formatEventDate(ev.start_time)}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#8B5CF6]" />
                          {ev.venue}, {ev.city}
                        </p>
                      </div>

                      {/* Availability & Booking Percentage */}
                      <div className="mt-4 rounded-xl border border-purple-500/20 bg-black/30 p-3">
                        <div className="flex justify-between text-[11px] font-semibold">
                          <span className="text-slate-300">
                            {ev.tickets_available ?? 0} tickets left
                          </span>
                          <span className="text-pink-300">{bookedPct}% booked</span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#EC4899]"
                            style={{ width: `${Math.min(100, bookedPct)}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-2.5">
                        <Link
                          to={`/events/${ev.slug || ev.id}`}
                          className="inline-flex items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#EC4899] px-3 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                        >
                          Book Now
                        </Link>
                        <Link
                          to={`/events/${ev.slug || ev.id}`}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-purple-500/35 bg-white/5 px-3 py-2.5 text-xs font-semibold text-purple-200 transition hover:bg-white/10"
                        >
                          Explore <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-xl border border-purple-500/30 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-xs font-semibold text-slate-300">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-xl border border-purple-500/30 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </PageTransition>
  );
}
