import { useEffect, useState } from 'react';
import AuroraBackground from './AuroraBackground';
import FloatingParticles from './FloatingParticles';

export default function BackgroundEffects({
  variant = 'dark',
  showGrid = true,
  showParticles = true,
  interactiveGlow = true,
  className = '',
}) {
  const [cursor, setCursor] = useState({ x: -500, y: -500 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq?.matches) {
      setReducedMotion(true);
      return;
    }

    if (!interactiveGlow || window.innerWidth < 768) return;

    const onMove = (e) => {
      setCursor({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [interactiveGlow]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <AuroraBackground variant={variant} />

      {/* Floating Blurred Orbs */}
      <div
        className={`animate-orb-slow absolute right-[12%] top-[14%] h-44 w-44 rounded-full blur-3xl ${
          variant === 'dark' ? 'bg-[#EC4899]/20' : 'bg-[#EC4899]/10'
        }`}
      />
      <div
        className={`animate-orb-slow absolute bottom-[12%] left-[10%] h-52 w-52 rounded-full blur-3xl ${
          variant === 'dark' ? 'bg-[#06B6D4]/20' : 'bg-[#06B6D4]/10'
        }`}
      />

      {/* Futuristic Animated Grid */}
      {showGrid && (
        <div
          className={`bg-cyber-grid absolute inset-0 ${
            variant === 'dark' ? 'opacity-25' : 'opacity-40'
          }`}
        />
      )}

      {/* Subtle Floating Particles */}
      {showParticles && !reducedMotion && <FloatingParticles count={10} />}

      {/* Desktop Cursor-Following Glow */}
      {interactiveGlow && !reducedMotion && (
        <div
          className="fixed hidden h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-opacity duration-300 md:block"
          style={{
            left: cursor.x,
            top: cursor.y,
            background:
              variant === 'dark'
                ? 'radial-gradient(circle, rgba(139,92,246,0.16) 0%, rgba(6,182,212,0.06) 45%, transparent 70%)'
                : 'radial-gradient(circle, rgba(99,102,241,0.10) 0%, transparent 65%)',
          }}
        />
      )}
    </div>
  );
}
