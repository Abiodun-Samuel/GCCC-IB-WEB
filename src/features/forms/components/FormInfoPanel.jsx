import { MapPin } from 'lucide-react';
import { cn } from '@/lib/cn';
import { FORM_KINDS } from '../utils/formKinds';

/**
 * The old forms page's left panel, from 1024px: the church, a line on how
 * the forms are read, the three forms with the open one marked, and where
 * the church is. Beside the form, never instead of it (phones have the form's
 * own heading and words).
 * @param {{ churchName: string, place: string | null, activeKind: string }} props
 */
export function FormInfoPanel({ churchName, place, activeKind }) {
  return (
    <aside
      aria-label="About these forms"
      className="relative isolate hidden flex-col gap-8 overflow-hidden rounded-control bg-feature p-8 text-on-feature lg:sticky lg:top-28 lg:flex"
    >
      <span aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 -z-10 size-48 rounded-full bg-primary-500/20 blur-3xl" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-12 -z-10 size-40 rounded-full bg-primary-500/10 blur-3xl" />
      <div className="flex flex-col gap-2.5">
        <p className="text-title font-semibold">{churchName}</p>
        <p className="text-ui text-on-feature-muted">We read every message. Your words matter to us, and to God.</p>
      </div>
      <hr className="border-on-feature/15" />
      <ul className="flex flex-col gap-3">
        {FORM_KINDS.map(({ id, label, icon: Icon }) => {
          const current = id === activeKind;
          return (
            <li key={id} className="flex items-center gap-3" aria-current={current ? 'true' : undefined}>
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-inner',
                  current ? 'bg-on-feature text-feature' : 'border border-on-feature/25 text-on-feature-muted',
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className={cn('text-ui font-semibold', current ? 'text-on-feature' : 'text-on-feature-muted')}>{label}</span>
            </li>
          );
        })}
      </ul>
      {place && (
        <p className="mt-auto flex items-center gap-1.5 text-caption text-on-feature-muted">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          {place}
        </p>
      )}
    </aside>
  );
}
