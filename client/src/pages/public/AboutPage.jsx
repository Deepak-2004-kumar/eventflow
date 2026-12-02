import { Link } from 'react-router-dom';
import { ShieldCheck, QrCode, Database, Cpu, ArrowRight, Sparkles } from 'lucide-react';
import PageTransition from '../../components/effects/PageTransition';
import BackgroundEffects from '../../components/effects/BackgroundEffects';
import GradientText from '../../components/effects/GradientText';
import GlassCard from '../../components/effects/GlassCard';

export default function AboutPage() {
  return (
    <PageTransition>
      <section className="relative overflow-hidden bg-[#0F172A] pt-28 pb-20 text-white">
        <BackgroundEffects variant="dark" showGrid showParticles interactiveGlow />
        <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-cyan-200">
            <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" /> Built for Modern Live Experiences
          </span>
          <h1 className="mt-6 font-display text-4xl font-extrabold sm:text-5xl">
            The Infrastructure Behind{' '}
            <GradientText variant="cyan-purple">Seamless Live Events</GradientText>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-slate-300">
            EventFlow unifies attendee discovery, concurrency-safe ticket reservations, HMAC-signed digital boarding passes, and real-time organizer & admin analytics in one full-stack architecture.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link to="/explore" className="btn-primary px-6 py-3">
              Explore Events <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/register"
              className="rounded-[14px] border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/20"
            >
              Start Hosting
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Database,
              title: 'Atomic PostgreSQL Locks',
              desc: 'Row-level FOR UPDATE transactions eliminate overselling during high-demand drops.',
            },
            {
              icon: QrCode,
              title: 'Cryptographic QR Passes',
              desc: 'HMAC-SHA256 signed payloads and atomic check-in updates block ticket forgery and reuse.',
            },
            {
              icon: ShieldCheck,
              title: 'HttpOnly Cookie Auth',
              desc: 'JWT access tokens and rotating refresh-token families with RBAC enforcement.',
            },
            {
              icon: Cpu,
              title: 'Real-Time Telemetry',
              desc: 'Dedicated Attendee, Organizer, and Admin dashboards powered by live SQL aggregates.',
            },
          ].map((item) => (
            <GlassCard key={item.title} variant="light" className="border-[#E2E8F0] bg-white p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] text-white">
                <item.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-lg font-bold text-[#0F172A]">{item.title}</h2>
              <p className="mt-2 text-sm text-[#64748B]">{item.desc}</p>
            </GlassCard>
          ))}
        </div>
      </section>
    </PageTransition>
  );
}
