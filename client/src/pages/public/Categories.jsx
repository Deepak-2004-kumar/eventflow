import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Headphones,
  Globe,
} from 'lucide-react';
import { api } from '../../services/api';
import PageTransition from '../../components/effects/PageTransition';
import RevealSection from '../../components/effects/RevealSection';
import BackgroundEffects from '../../components/effects/BackgroundEffects';
import AnimatedGradientText from '../../components/effects/AnimatedGradientText';
import FloatingCard from '../../components/effects/FloatingCard';
import GlassCard from '../../components/effects/GlassCard';
import CategoryCard from '../../components/home/CategoryCard';

const CATEGORY_CATALOG = [
  {
    key: 'music',
    title: 'MUSIC',
    slug: 'music-festivals',
    image:
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80',
  },
  {
    key: 'technology',
    title: 'TECHNOLOGY',
    slug: 'technology-ai',
    image:
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80',
  },
  {
    key: 'business',
    title: 'BUSINESS',
    slug: 'business-leadership',
    image:
      'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1000&q=80',
  },
  {
    key: 'sports',
    title: 'SPORTS',
    slug: 'sports',
    image:
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1000&q=80',
  },
  {
    key: 'art',
    title: 'ART',
    slug: 'design-creative',
    image:
      'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1000&q=80',
  },
  {
    key: 'education',
    title: 'EDUCATION',
    slug: 'education',
    image:
      'https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=1000&q=80',
  },
];

export default function Categories() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const selectedKey = searchParams.get('selected') || '';

  const { data: dbCategories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/events/categories')).data.data.categories,
  });

  const getCategoryCount = (slug) => {
    const match = dbCategories.find(
      (c) => c.slug === slug || c.name?.toLowerCase().includes(slug.split('-')[0])
    );
    return match?.event_count ?? 0;
  };

  return (
    <PageTransition className="bg-[#07051A] text-white">
      {/* A. Categories Hero Banner */}
      <section className="relative overflow-hidden pt-28 pb-16">
        <img
          src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1600&q=80"
          alt="Concert lighting atmosphere"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#07051A]/80 via-[#0B0A27]/85 to-[#07051A]" />
        <BackgroundEffects variant="dark" showGrid showParticles interactiveGlow={false} />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-[#7C3AED]/15 px-4 py-1.5 text-xs font-semibold text-purple-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" /> Curated Event Tracks
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[54px]">
              Browse by{' '}
              <AnimatedGradientText variant="purple-blue">Categories</AnimatedGradientText>
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-300 sm:text-lg">
              Find your favorite events across different categories.
            </p>
          </div>

          {/* Glowing Calendar Illustration */}
          <div className="flex justify-start lg:col-span-5 lg:justify-end">
            <FloatingCard duration={6} offset={8}>
              <GlassCard
                glow
                className="w-full max-w-xs border-purple-400/40 bg-[#0B0A27]/85 p-5 shadow-[0_0_40px_-8px_rgba(168,85,247,0.55)]"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] via-[#A855F7] to-[#EC4899] text-white shadow-glow">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">Event Calendar</p>
                      <p className="text-[11px] text-purple-300">6 Active Categories</p>
                    </div>
                  </div>
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#06B6D4]" />
                </div>

                <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] text-slate-300">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                    <span key={i} className="font-bold text-purple-300">
                      {d}
                    </span>
                  ))}
                  {[12, 13, 14, 15, 16, 17, 18].map((day) => (
                    <span
                      key={day}
                      className={`rounded-lg py-1 font-semibold ${
                        day === 14 || day === 17
                          ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white shadow-sm'
                          : 'bg-white/5'
                      }`}
                    >
                      {day}
                    </span>
                  ))}
                </div>
              </GlassCard>
            </FloatingCard>
          </div>
        </div>
      </section>

      {/* B. Three-Column Category Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <RevealSection>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_CATALOG.map((cat) => (
              <CategoryCard
                key={cat.key}
                title={cat.title}
                count={getCategoryCount(cat.slug)}
                image={cat.image}
                isSelected={selectedKey === cat.key}
                onClick={() => navigate(`/explore?category=${cat.slug}`)}
              />
            ))}
          </div>
        </RevealSection>
      </section>

      {/* C. Explore More Events Promotional Banner */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <RevealSection>
          <div className="relative overflow-hidden rounded-[28px] border border-purple-400/35 shadow-[0_0_50px_-10px_rgba(236,72,153,0.45)]">
            <img
              src="https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1600&q=80"
              alt="Concert crowd"
              className="absolute inset-0 h-full w-full object-cover"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#07051A]/95 via-[#4C1D95]/85 to-[#EC4899]/75" />

            <div className="relative z-10 flex flex-col items-start justify-between gap-6 px-7 py-12 sm:px-12 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
                  Explore More Events
                </h2>
                <p className="mt-2 text-sm text-purple-100 sm:text-base">
                  Discover endless possibilities and be part of something amazing.
                </p>
              </div>
              <Link
                to="/explore"
                className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-extrabold text-[#07051A] shadow-xl transition hover:-translate-y-0.5 hover:bg-purple-50"
              >
                Explore All Events <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* D. Platform Benefits */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <RevealSection>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: 'Secure Booking',
                subtitle: '100% Safe & Secure',
                desc: 'Concurrency-locked inventory and HMAC-verified QR passes protect every order.',
                grad: 'from-[#06B6D4] to-[#7C3AED]',
              },
              {
                icon: Headphones,
                title: '24/7 Support',
                subtitle: "We're here to help",
                desc: 'Dedicated attendee and organizer support with real-time notifications.',
                grad: 'from-[#7C3AED] to-[#EC4899]',
              },
              {
                icon: Globe,
                title: 'Trusted Platform',
                subtitle: 'Join millions worldwide',
                desc: 'Powering live festivals, conferences, and community gatherings globally.',
                grad: 'from-[#EC4899] to-[#A855F7]',
              },
            ].map((b) => (
              <div
                key={b.title}
                className="rounded-2xl border border-purple-500/25 bg-[#0B0A27] p-6 transition hover:-translate-y-1 hover:border-[#A855F7]/60 hover:shadow-[0_0_24px_-8px_rgba(168,85,247,0.45)]"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${b.grad} text-white`}
                >
                  <b.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-white">{b.title}</h3>
                <p className="text-xs font-semibold text-cyan-300">{b.subtitle}</p>
                <p className="mt-2 text-sm text-slate-400">{b.desc}</p>
              </div>
            ))}
          </div>
        </RevealSection>
      </section>
    </PageTransition>
  );
}
