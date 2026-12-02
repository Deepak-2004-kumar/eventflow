import { motion } from 'framer-motion';

export default function FloatingCard({
  children,
  delay = 0,
  offset = 8,
  duration = 5.5,
  className = '',
}) {
  return (
    <motion.div
      animate={{ y: [0, -offset, 0] }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
