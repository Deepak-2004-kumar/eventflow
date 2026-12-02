import { motion } from 'framer-motion';

const VARIANTS = {
  'purple-pink': 'from-[#A855F7] via-[#EC4899] to-[#F472B6]',
  'cyan-purple': 'from-[#06B6D4] via-[#8B5CF6] to-[#A855F7]',
  'purple-blue': 'from-[#7C3AED] via-[#6366F1] to-[#06B6D4]',
};

export default function AnimatedGradientText({
  children,
  variant = 'purple-pink',
  className = '',
}) {
  const grad = VARIANTS[variant] || VARIANTS['purple-pink'];
  return (
    <motion.span
      initial={{ backgroundPosition: '0% 50%' }}
      animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
      transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
      style={{ backgroundSize: '200% 200%' }}
      className={`bg-gradient-to-r ${grad} bg-clip-text text-transparent ${className}`}
    >
      {children}
    </motion.span>
  );
}
