import { memo } from 'react';
import { motion as Motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { EASE_OUT } from './motion';
import { BRAND } from '@/features/homepage/components/shared/AnimatedBackground';
import Reveal from './Reveal';

// The eyebrow is small: on white it takes the darker brand blue to reach 4.5:1 (WCAG AA).
const TONE = {
  dark: { title: 'text-white', subtitle: 'text-white/70', eyebrow: 'text-[#0998d5]' },
  light: {
    title: 'text-gray-900 dark:text-white',
    subtitle: 'text-gray-500 dark:text-gray-400',
    eyebrow: 'text-[#0778aa] dark:text-[#0998d5]',
  },
};

/**
 * The single section header for the home page.
 * Replaced the old site's near-identical local copies (About, the quick actions).
 */
const SectionHeader = ({
  eyebrow,
  titleId,
  titleLead,
  titleAccent,
  subtitle,
  tone = 'dark',
  action,
  className,
}) => {
  const t = TONE[tone] ?? TONE.dark;

  return (
    <Reveal className={cn('flex flex-col gap-3 mb-16 sm:mb-24', className)}>
      {eyebrow && (
        <div className="flex items-center gap-2.5">
          {/* The rule draws itself in as the header arrives (owner, 2026-12-11: "add animations and live"). */}
          <Motion.div
            data-eyebrow-rule=""
            className="w-5 h-0.5 rounded-full shrink-0 origin-left"
            style={{ background: BRAND }}
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.15, ease: EASE_OUT }}
          />
          <span className={`text-[10px] font-black uppercase tracking-[0.24em] ${t.eyebrow}`}>
            {eyebrow}
          </span>
        </div>
      )}

      <div className="flex items-end justify-between gap-6 flex-wrap">
        <h2
          id={titleId}
          className={`text-3xl sm:text-4xl font-bold leading-tight tracking-tight ${t.title}`}
        >
          {titleLead && <span>{titleLead}</span>}
          {titleLead && titleAccent && ' '}
          {titleAccent && <span style={{ color: BRAND }}>{titleAccent}</span>}
        </h2>
        {action}
      </div>

      {subtitle && (
        <p className={`text-base leading-relaxed max-w-lg ${t.subtitle}`}>{subtitle}</p>
      )}
    </Reveal>
  );
};

export default memo(SectionHeader);
