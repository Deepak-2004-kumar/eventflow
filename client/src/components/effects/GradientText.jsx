const GRADIENT_VARIANTS = {
  'indigo-purple': 'from-[#6366F1] via-[#8B5CF6] to-[#A855F7]',
  'purple-pink': 'from-[#8B5CF6] via-[#EC4899] to-[#F43F5E]',
  'cyan-blue': 'from-[#06B6D4] via-[#3B82F6] to-[#6366F1]',
  'pink-violet': 'from-[#EC4899] via-[#A855F7] to-[#6366F1]',
  'cyan-purple': 'from-[#06B6D4] via-[#6366F1] to-[#8B5CF6]',
};

export default function GradientText({
  children,
  variant = 'purple-pink',
  className = '',
}) {
  const grad = GRADIENT_VARIANTS[variant] || GRADIENT_VARIANTS['purple-pink'];
  return (
    <span className={`bg-gradient-to-r ${grad} bg-clip-text text-transparent ${className}`}>
      {children}
    </span>
  );
}
