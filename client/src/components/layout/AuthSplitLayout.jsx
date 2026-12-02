import { Sparkles, ShieldCheck, QrCode, BarChart3 } from 'lucide-react';
import BackgroundEffects from '../effects/BackgroundEffects';
import GradientText from '../effects/GradientText';
import FloatingCard from '../effects/FloatingCard';
import GlassCard from '../effects/GlassCard';
import PageTransition from '../effects/PageTransition';

export default function AuthSplitLayout({ title, subtitle, children }) {
  return (
    <PageTransition className="pt-20">
      <div className="mx-auto grid min-h-[84vh] max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left Branded Animated Gradient Panel */}
        <div className="hidden lg:col-span-6 lg:block">
          <div className="relative overflow-hidden rounded-[26px] bg-[#0F172A] p-10 text-white shadow-card">
            <BackgroundEffects variant="dark" showGrid showParticles interactiveGlow={false} />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" /> EventFlow Platform
              </div>

              <h2 className="mt-6 font-display text-3xl font-extrabold leading-tight">
                Run standout events from{' '}
                <GradientText variant="purple-pink">ticket drop</GradientText> to{' '}
                <GradientText variant="cyan-blue">door scan.</GradientText>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Trusted by modern organizers, teams, and attendees for frictionless reservations, cryptographic QR passes, and real-time analytics.
              </p>

              <div className="mt-8 space-y-4">
                {[
                  {
                    icon: ShieldCheck,
                    title: 'HttpOnly Cookie Security',
                    desc: 'Rotating refresh tokens and role-enforced API permissions.',
                    delay: 0,
                  },
                  {
                    icon: QrCode,
                    title: 'Digital Boarding Passes',
                    desc: 'Instant HMAC-signed QR tickets with zero duplicate entry.',
                    delay: 0.5,
                  },
                  {
                    icon: BarChart3,
                    title: 'Live SaaS Telemetry',
                    desc: 'Track ticket sales, revenue, and attendance rates in real time.',
                    delay: 1,
                  },
                ].map((feat) => (
                  <FloatingCard key={feat.title} offset={4} duration={6.5} delay={feat.delay}>
                    <GlassCard glow className="flex items-start gap-3.5 p-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] text-white">
                        <feat.icon className="h-4.5 w-4.5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{feat.title}</p>
                        <p className="mt-0.5 text-xs text-slate-300">{feat.desc}</p>
                      </div>
                    </GlassCard>
                  </FloatingCard>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="mx-auto w-full max-w-md lg:col-span-6">
          <div className="card p-7 sm:p-9">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">{title}</h1>
              <p className="mt-1 text-sm text-[#64748B]">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
