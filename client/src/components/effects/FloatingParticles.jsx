import { useMemo } from 'react';

const SEEDED_PARTICLES = [
  { left: '8%', top: '18%', size: 4, duration: '8s', delay: '0s', color: '#8B5CF6' },
  { left: '19%', top: '72%', size: 3, duration: '11s', delay: '1.2s', color: '#06B6D4' },
  { left: '31%', top: '28%', size: 5, duration: '10s', delay: '0.5s', color: '#EC4899' },
  { left: '44%', top: '82%', size: 3, duration: '12s', delay: '2s', color: '#6366F1' },
  { left: '56%', top: '16%', size: 4, duration: '9s', delay: '1.5s', color: '#06B6D4' },
  { left: '68%', top: '62%', size: 5, duration: '13s', delay: '0.8s', color: '#8B5CF6' },
  { left: '78%', top: '24%', size: 3, duration: '8.5s', delay: '2.2s', color: '#EC4899' },
  { left: '88%', top: '76%', size: 4, duration: '10.5s', delay: '1s', color: '#6366F1' },
  { left: '14%', top: '48%', size: 3, duration: '11.5s', delay: '0.3s', color: '#06B6D4' },
  { left: '92%', top: '42%', size: 4, duration: '9.5s', delay: '1.8s', color: '#EC4899' },
];

export default function FloatingParticles({ count = 10, className = '' }) {
  const particles = useMemo(() => SEEDED_PARTICLES.slice(0, count), [count]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {particles.map((p, idx) => (
        <span
          key={idx}
          className="animate-particle absolute rounded-full"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            animationDelay: p.delay,
            '--particle-duration': p.duration,
          }}
        />
      ))}
    </div>
  );
}
