import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/** Fades/slides a section in the first time it scrolls into view.
 *  Same external API as before (children/className/delayMs) -- only the
 *  animation engine underneath changed, from a CSS transition to Framer Motion. */
export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
}: {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.35, delay: delayMs / 1000, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
