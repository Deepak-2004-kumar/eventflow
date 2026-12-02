import { Link } from 'react-router-dom';
import { Calendar, Heart, MapPin, Star, ArrowRight } from 'lucide-react';
import { formatCurrency, formatEventDate } from '../../utils/format';

const FALLBACK_IMG =
  'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1000&q=80';

export default function FeaturedEvents({ events = [], isLoading, onToggleFavorite }) {
  return (
    <section className="relative bg-[#07051A] py-16 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#A855F7]">
              Curated Selection
            </span>
            <h2 className="mt-1 flex items-center gap-2 font-display text-3xl font-extrabold sm:text-4xl">
              <Star className="h-7 w-7 fill-[#EC4899] text-[#EC4899]" />
              <span>Featured Events</span>
            </h2>
          </div>

          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#0B0A27] px-4 py-2 text-xs font-semibold text-purple-200 transition hover:border-pink-400/60 hover:text-white"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-[#0B0A27]" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {events.slice(0, 4).map((ev) => {
              const minPrice = Number(ev.min_price ?? 0);
              return (
                <article
                  key={ev.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0B0A27] shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A855F7]/70 hover:shadow-[0_0_28px_-6px_rgba(168,85,247,0.45)]"
                >
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={ev.banner_url || FALLBACK_IMG}
                      alt={ev.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A27] via-transparent to-transparent" />

                    {ev.category_name && (
                      <span className="absolute left-3 top-3 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {ev.category_name}
                      </span>
                    )}

                    {onToggleFavorite && (
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(ev.id)}
                        aria-label="Favorite event"
                        className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition ${
                          ev.is_favorited
                            ? 'bg-[#EC4899] text-white'
                            : 'bg-black/50 text-white hover:bg-[#EC4899]'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${ev.is_favorited ? 'fill-current' : ''}`} />
                      </button>
                    )}

                    <span className="absolute bottom-2.5 right-3 rounded-lg bg-black/75 px-2.5 py-1 text-xs font-bold text-cyan-300 backdrop-blur">
                      {minPrice === 0 ? 'Free' : formatCurrency(minPrice)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <p className="flex items-center gap-1 text-[11px] font-semibold text-purple-300">
                      <Calendar className="h-3 w-3 text-[#EC4899]" />
                      {formatEventDate(ev.start_time, 'MMM d, yyyy')}
                    </p>
                    <h3 className="mt-1.5 font-display text-base font-bold text-white line-clamp-2 group-hover:text-purple-300">
                      {ev.title}
                    </h3>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                      <span className="truncate">
                        {ev.venue}, {ev.city}
                      </span>
                    </p>

                    <div className="mt-auto pt-4">
                      <Link
                        to={`/events/${ev.slug || ev.id}`}
                        className="inline-flex w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
