import { Link } from 'react-router-dom';
import {
  Music,
  Cpu,
  Briefcase,
  Trophy,
  Palette,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';

const HOME_CATEGORIES = [
  {
    key: 'music',
    title: 'Music',
    slugMatch: 'music-festivals',
    icon: Music,
    gradient: 'from-[#7C3AED]/25 via-[#0B0A27] to-[#EC4899]/20',
    iconBg: 'from-[#8B5CF6] to-[#EC4899]',
  },
  {
    key: 'technology',
    title: 'Technology',
    slugMatch: 'technology-ai',
    icon: Cpu,
    gradient: 'from-[#06B6D4]/25 via-[#0B0A27] to-[#7C3AED]/20',
    iconBg: 'from-[#06B6D4] to-[#6366F1]',
  },
  {
    key: 'business',
    title: 'Business',
    slugMatch: 'business-leadership',
    icon: Briefcase,
    gradient: 'from-[#3B82F6]/25 via-[#0B0A27] to-[#8B5CF6]/20',
    iconBg: 'from-[#3B82F6] to-[#7C3AED]',
  },
  {
    key: 'sports',
    title: 'Sports',
    slugMatch: 'sports',
    icon: Trophy,
    gradient: 'from-[#10B981]/25 via-[#0B0A27] to-[#06B6D4]/20',
    iconBg: 'from-[#10B981] to-[#06B6D4]',
  },
  {
    key: 'art',
    title: 'Art',
    slugMatch: 'design-creative',
    icon: Palette,
    gradient: 'from-[#EC4899]/25 via-[#0B0A27] to-[#A855F7]/20',
    iconBg: 'from-[#EC4899] to-[#A855F7]',
  },
  {
    key: 'education',
    title: 'Education',
    slugMatch: 'education',
    icon: GraduationCap,
    gradient: 'from-[#F59E0B]/20 via-[#0B0A27] to-[#7C3AED]/20',
    iconBg: 'from-[#F59E0B] to-[#EC4899]',
  },
];

export default function PopularCategories({ dbCategories = [] }) {
  const getCount = (slugMatch) => {
    const found = dbCategories.find(
      (c) => c.slug === slugMatch || c.name?.toLowerCase().includes(slugMatch.split('-')[0])
    );
    return found?.event_count ?? 0;
  };

  return (
    <section className="relative border-y border-purple-500/15 bg-[#0B0A27] py-16 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Browse By Vibe
            </span>
            <h2 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl">
              Popular Categories
            </h2>
          </div>

          <Link
            to="/categories"
            className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-[#07051A] px-4 py-2 text-xs font-semibold text-purple-200 transition hover:border-cyan-400/60 hover:text-white"
          >
            View All Categories <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {HOME_CATEGORIES.map((cat) => {
            const count = getCount(cat.slugMatch);
            return (
              <Link
                key={cat.key}
                to={`/categories?selected=${cat.key}`}
                className={`group flex flex-col items-center rounded-2xl border border-purple-500/25 bg-gradient-to-br ${cat.gradient} p-5 text-center transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A855F7] hover:shadow-[0_0_24px_-6px_rgba(168,85,247,0.5)]`}
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${cat.iconBg} text-white shadow-md transition-transform group-hover:scale-110`}
                >
                  <cat.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-sm font-bold text-white">{cat.title}</h3>
                <p className="mt-1 text-xs font-medium text-purple-200/80">{count} Events</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
