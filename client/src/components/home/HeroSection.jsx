import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, MapPin, Sparkles, ArrowRight, Ticket, Users } from 'lucide-react';
import BackgroundEffects from '../effects/BackgroundEffects';
import AnimatedGradientText from '../effects/AnimatedGradientText';
import FloatingCard from '../effects/FloatingCard';
import GlassCard from '../effects/GlassCard';

export default function HeroSection({ stats }) {
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (location.trim()) params.set('city', location.trim());
    if (date) params.set('dateFrom', date);
    navigate(`/explore${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <section className="relative overflow-hidden bg-[#07051A] pt-24 text-white">
      <BackgroundEffects variant="dark" showGrid showParticles interactiveGlow />

      {/* Extra neon edge glows */}
      <div className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-[#7C3AED]/30 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-[#EC4899]/25 blur-[120px]" />

      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
        {/* Left Hero Column */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-6"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-[#7C3AED]/15 px-4 py-1.5 text-xs font-semibold text-purple-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" />
            Discover Experiences
          </span>

          <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[58px]">
            <span className="text-white">Discover </span>
            <AnimatedGradientText variant="purple-pink">Events.</AnimatedGradientText>
            <br />
            <span className="text-white">Create </span>
            <AnimatedGradientText variant="cyan-purple">Memories.</AnimatedGradientText>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Find and book amazing events, from concerts to conferences, all in one place.
          </p>

          {/* Advanced Search Bar */}
          <form
            onSubmit={handleSubmit}
            className="mt-7 grid gap-2.5 rounded-2xl border border-purple-400/25 bg-[#0B0A27]/85 p-2.5 shadow-[0_0_32px_-8px_rgba(124,58,237,0.45)] backdrop-blur-xl sm:grid-cols-12"
          >
            <div className="relative sm:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-purple-300" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events..."
                className="w-full rounded-xl bg-white/5 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-400 focus:bg-white/10 focus:outline-none"
              />
            </div>

            <div className="relative sm:col-span-3">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-cyan-300" />
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                aria-label="Location selector"
                className="w-full rounded-xl bg-white/5 py-2.5 pl-9 pr-2 text-sm text-white focus:bg-[#0B0A27] focus:outline-none"
              >
                <option value="">All Cities</option>
                <option value="San Francisco">San Francisco</option>
                <option value="New York">New York</option>
                <option value="Austin">Austin</option>
                <option value="Chicago">Chicago</option>
                <option value="Seattle">Seattle</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Date selector"
                className="w-full rounded-xl bg-white/5 px-2.5 py-2.5 text-xs text-white focus:bg-white/10 focus:outline-none [color-scheme:dark]"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-4 py-2.5 text-sm font-bold text-white shadow-[0_0_20px_rgba(236,72,153,0.45)] transition hover:brightness-110 sm:col-span-2"
            >
              Search
            </button>
          </form>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#EC4899] px-6 py-3.5 text-sm font-bold text-white shadow-[0_0_26px_rgba(168,85,247,0.5)] transition hover:-translate-y-0.5 hover:brightness-110"
            >
              Explore Events <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/organizer/create-event"
              className="inline-flex items-center gap-2 rounded-2xl border border-purple-400/35 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-white/10"
            >
              Create Event
            </Link>
          </div>
        </motion.div>

        {/* Right Image Collage + Floating Stats Cards */}
        <div className="relative lg:col-span-6">
          <div className="grid grid-cols-12 gap-3.5">
            {/* Column 1: Concert + Tech Conference */}
            <div className="col-span-6 space-y-3.5">
              <FloatingCard duration={6} offset={7}>
                <div className="group relative overflow-hidden rounded-2xl border border-purple-400/30 shadow-[0_0_24px_-6px_rgba(168,85,247,0.4)]">
                  <img
                    src="https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=700&q=80"
                    alt="Live music concert"
                    className="h-44 w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07051A]/85 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 left-3 rounded-full bg-[#EC4899]/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Live Concerts
                  </span>
                </div>
              </FloatingCard>

              <FloatingCard duration={7} delay={0.4} offset={6}>
                <div className="group relative overflow-hidden rounded-2xl border border-cyan-400/30 shadow-[0_0_24px_-6px_rgba(6,182,212,0.35)]">
                  <img
                    src="https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=700&q=80"
                    alt="Technology conference"
                    className="h-40 w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07051A]/85 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 left-3 rounded-full bg-[#06B6D4]/90 px-2.5 py-0.5 text-[10px] font-bold text-slate-950">
                    Tech Summits
                  </span>
                </div>
              </FloatingCard>
            </div>

            {/* Column 2: Performance + Festival + Floating Stat Cards */}
            <div className="col-span-6 space-y-3.5 pt-6">
              <FloatingCard duration={5.5} delay={0.2} offset={8}>
                <GlassCard glow className="border-purple-400/30 bg-[#0B0A27]/85 p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#EC4899] text-white">
                      <Ticket className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-extrabold text-white">
                        {stats?.total_events ? `${stats.total_events}+ Live` : '10K+ Events'}
                      </p>
                      <p className="text-[11px] text-purple-200">Events Happening</p>
                    </div>
                  </div>
                </GlassCard>
              </FloatingCard>

              <FloatingCard duration={6.5} delay={0.7} offset={7}>
                <div className="group relative overflow-hidden rounded-2xl border border-pink-400/30 shadow-xl">
                  <img
                    src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=700&q=80"
                    alt="Festival crowd"
                    className="h-44 w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07051A]/85 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 left-3 rounded-full bg-[#A855F7]/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Live Festivals
                  </span>
                </div>
              </FloatingCard>

              <FloatingCard duration={7.2} delay={1} offset={6}>
                <GlassCard glow className="border-cyan-400/30 bg-[#0B0A27]/85 p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#06B6D4] to-[#7C3AED] text-white">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-extrabold text-white">
                        {stats?.tickets_booked ? `${stats.tickets_booked}+` : '2M+'}
                      </p>
                      <p className="text-[11px] text-cyan-200">Happy Attendees</p>
                    </div>
                  </div>
                </GlassCard>
              </FloatingCard>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
