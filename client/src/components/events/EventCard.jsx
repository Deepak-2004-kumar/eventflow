import { Calendar, Heart, MapPin, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency, formatEventDate } from '../../utils/format';

const FALLBACK_BANNER =
  'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80';

export default function EventCard({ event, onToggleFavorite }) {
  const minPrice = Number(event.min_price ?? 0);
  const available = Number(event.tickets_available ?? 0);

  return (
    <article className="group flex flex-col overflow-hidden rounded-[20px] border border-[#E2E8F0] bg-white shadow-soft transition-all duration-300 hover:-translate-y-1.5 hover:border-indigo-200 hover:shadow-card">
      <div className="relative h-48 overflow-hidden bg-slate-900">
        <img
          src={event.banner_url || FALLBACK_BANNER}
          alt={event.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
          {event.category_name && (
            <span className="rounded-full bg-gradient-to-r from-[#6366F1] via-[#8B5CF6] to-[#EC4899] px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
              {event.category_name}
            </span>
          )}
          {event.is_featured && (
            <span className="rounded-full bg-[#06B6D4] px-2.5 py-1 text-[11px] font-semibold text-slate-950 shadow-sm">
              Featured
            </span>
          )}
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleFavorite(event.id);
            }}
            aria-label={event.is_favorited ? 'Remove from favorites' : 'Save to favorites'}
            className={`absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-all ${
              event.is_favorited
                ? 'bg-[#EC4899] text-white shadow-md scale-105'
                : 'bg-white/90 text-slate-600 hover:bg-white hover:text-[#EC4899]'
            }`}
          >
            <Heart className={`h-4 w-4 ${event.is_favorited ? 'fill-current' : ''}`} />
          </button>
        )}

        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between">
          <span className="rounded-lg bg-slate-950/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
            {minPrice === 0 ? 'Free' : `From ${formatCurrency(minPrice)}`}
          </span>
          {available > 0 && available <= 25 && (
            <span className="rounded-lg bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">
              Only {available} left
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6366F1]">
          <Calendar className="h-3.5 w-3.5" />
          <span>{formatEventDate(event.start_time, 'EEE, MMM d • h:mm a')}</span>
        </div>

        <Link to={`/events/${event.slug || event.id}`} className="mt-2 block">
          <h3 className="font-display text-lg font-bold leading-snug text-[#0F172A] transition-colors group-hover:text-[#6366F1] line-clamp-2">
            {event.title}
          </h3>
        </Link>

        <p className="mt-1.5 text-sm text-[#64748B] line-clamp-2">
          {event.short_description || event.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3.5">
            <span className="inline-flex min-w-0 items-center gap-1 text-xs text-[#64748B]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">
                {event.venue ? `${event.venue}, ` : ''}
                {event.city}
              </span>
            </span>

            <Link
              to={`/events/${event.slug || event.id}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-[#6366F1] transition-colors hover:bg-gradient-to-r hover:from-[#6366F1] hover:to-[#8B5CF6] hover:text-white"
            >
              View Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
