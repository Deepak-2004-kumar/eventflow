import { ArrowUpRight } from 'lucide-react';

export default function CategoryCard({
  title,
  count = 0,
  image,
  isSelected = false,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex h-64 w-full flex-col justify-end overflow-hidden rounded-[22px] border text-left transition-all duration-300 hover:-translate-y-1.5 ${
        isSelected
          ? 'border-[#EC4899] ring-2 ring-[#EC4899]/50 shadow-[0_0_32px_-6px_rgba(236,72,153,0.65)]'
          : 'border-purple-500/30 hover:border-[#A855F7] hover:shadow-[0_0_28px_-6px_rgba(168,85,247,0.5)]'
      }`}
    >
      <img
        src={image}
        alt={title}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07051A] via-[#0B0A27]/65 to-transparent" />

      <div className="relative z-10 flex items-end justify-between gap-3 p-5">
        <div>
          <span className="inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200 backdrop-blur-md">
            {count} Events
          </span>
          <h3 className="mt-2 font-display text-2xl font-extrabold uppercase tracking-wide text-white">
            {title}
          </h3>
        </div>

        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-white shadow-[0_0_16px_rgba(168,85,247,0.6)] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12">
          <ArrowUpRight className="h-5 w-5" />
        </span>
      </div>
    </button>
  );
}
