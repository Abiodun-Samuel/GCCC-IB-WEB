import { ArrowLeft } from 'lucide-react';
import { Link as RouterLink } from 'react-router';
import { cn } from '@/lib/cn';
import { TOUCH_HEIGHT } from '../controlSize';

const TONES = {
  page: 'text-caption text-ink-muted hover:text-ink',
  feature: `text-ui text-on-feature-muted hover:text-on-feature ${TOUCH_HEIGHT}`,
};

/**
 * The small "← List" link above a page opened from a list (2C item 14), read
 * as "Back to List". PageHeader draws it; so do a person's page above its banner, and the
 * website's hero.
 * @param {{ to: string, label: string, state?: unknown, tone?: 'page' | 'feature' }} props `label` names where it
 *   goes ("First timers"); `tone` `feature` on our navy, a little larger
 */
export function BackLink({ to, label, state, tone = 'page' }) {
  return (
    <RouterLink
      to={to}
      state={state}
      aria-label={`Back to ${label}`}
      className={cn('inline-flex items-center gap-1.5 self-start rounded-inner font-medium transition-colors', TONES[tone])}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {label}
    </RouterLink>
  );
}
