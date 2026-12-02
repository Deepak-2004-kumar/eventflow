export default function GlassCard({
  children,
  variant = 'dark',
  glow = false,
  className = '',
}) {
  const base =
    variant === 'dark'
      ? 'border-white/15 bg-white/[0.06] text-white backdrop-blur-xl'
      : 'border-white/60 bg-white/75 text-[#0F172A] backdrop-blur-xl';

  return (
    <div
      className={`rounded-[20px] border shadow-card ${
        glow ? 'ring-1 ring-[#8B5CF6]/30' : ''
      } ${base} ${className}`}
    >
      {children}
    </div>
  );
}
