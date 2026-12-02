export default function AuroraBackground({ variant = 'dark', className = '' }) {
  const isDark = variant === 'dark';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Layer 1: Indigo / Electric Purple Sweep */}
      <div
        className={`animate-aurora-a absolute -left-1/4 -top-1/3 h-[520px] w-[520px] rounded-full blur-[110px] ${
          isDark
            ? 'bg-gradient-to-br from-[#6366F1]/40 via-[#8B5CF6]/30 to-transparent'
            : 'bg-gradient-to-br from-[#6366F1]/20 via-[#8B5CF6]/15 to-transparent'
        }`}
      />
      {/* Layer 2: Neon Pink / Cyan Counter-Sweep */}
      <div
        className={`animate-aurora-b absolute -bottom-1/3 -right-1/4 h-[560px] w-[560px] rounded-full blur-[120px] ${
          isDark
            ? 'bg-gradient-to-tl from-[#06B6D4]/30 via-[#EC4899]/25 to-[#8B5CF6]/20'
            : 'bg-gradient-to-tl from-[#06B6D4]/15 via-[#EC4899]/12 to-transparent'
        }`}
      />
      {/* Layer 3: Center Highlight */}
      <div
        className={`animate-orb-slow absolute left-1/3 top-1/4 h-[360px] w-[360px] rounded-full blur-[100px] ${
          isDark ? 'bg-[#8B5CF6]/20' : 'bg-[#6366F1]/10'
        }`}
      />
    </div>
  );
}
