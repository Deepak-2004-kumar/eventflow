import { motion } from 'framer-motion';

export default function AnimatedButton({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}) {
  const styles =
    variant === 'primary'
      ? 'bg-gradient-to-r from-[#6366F1] via-[#8B5CF6] to-[#EC4899] text-white shadow-glow'
      : variant === 'cyan'
      ? 'bg-gradient-to-r from-[#06B6D4] to-[#6366F1] text-white shadow-md'
      : variant === 'glass'
      ? 'border border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/15'
      : 'border border-[#E2E8F0] bg-white text-[#0F172A] hover:border-indigo-300';

  return (
    <motion.button
      type={type}
      whileHover={{ scale: 1.02, y: -1 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.16 }}
      className={`inline-flex items-center justify-center gap-2 rounded-[14px] px-5 py-2.5 text-sm font-semibold transition-shadow focus:outline-none focus:ring-2 focus:ring-[#6366F1] focus:ring-offset-2 disabled:opacity-50 ${styles} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
