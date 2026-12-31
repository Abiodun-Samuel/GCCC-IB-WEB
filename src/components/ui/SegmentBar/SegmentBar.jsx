import { cn } from '@/lib/cn';

const FILLS = {
  primary: 'bg-action',
  success: 'bg-success-solid',
  neutral: 'bg-ink-subtle',
};

/**
 * A short count shown as a row of segments, the first ones filled (a first
 * timer's stage of seven, their visits of five). Decoration: the words beside
 * it say the count, so it is hidden from assistive technology.
 * @param {{ total: number, filled: number, tone?: 'primary' | 'success' | 'neutral', className?: string }} props
 *   `neutral` is for a count that is on hold (a journey paused while follow-up is stopped).
 */
export function SegmentBar({ total, filled, tone = 'primary', className }) {
  const done = Math.min(Math.max(filled, 0), total);

  return (
    <div aria-hidden="true" className={cn('flex gap-1.5', className)}>
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          data-segment=""
          data-filled={index < done ? '' : undefined}
          className={cn('h-1.5 flex-1 rounded-full', index < done ? FILLS[tone] : 'bg-line-strong')}
        />
      ))}
    </div>
  );
}
