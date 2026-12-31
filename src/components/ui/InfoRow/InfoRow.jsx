import { cn } from '@/lib/cn';

// The icon's square in the chip looks: on the dark banner it is the feature panel's own tint.
const CHIP = 'absolute top-0 left-0 flex size-8 items-center justify-center rounded-inner';

const LOOKS = {
  plain: {
    group: 'flex flex-col gap-0.5',
    term: 'flex items-center gap-3 text-caption text-ink-muted',
    icon: 'size-4 shrink-0 text-ink-subtle',
    value: 'min-w-0 pl-7 text-ui text-ink wrap-break-word',
  },
  chip: {
    group: 'relative flex min-h-8 flex-col gap-0.5 pl-11',
    term: 'text-caption text-ink-muted',
    chip: cn(CHIP, 'bg-accent-soft text-accent'),
    value: 'min-w-0 text-ui text-ink wrap-break-word',
  },
  feature: {
    group: 'relative flex min-h-8 flex-col gap-0.5 pl-11',
    term: 'text-caption text-on-feature-muted',
    chip: cn(CHIP, 'bg-on-feature/10 text-primary-300'),
    value: 'min-w-0 text-ui font-medium text-on-feature wrap-break-word',
  },
};

/**
 * One labelled fact in a details list (`<dl>`), with a small icon beside the
 * term: the icon is decoration, the term says what it is. Valid list markup
 * (a div holding just the `<dt>` and the `<dd>`), so screen readers pair the
 * two; the value sits under the term, in line with its words.
 * @param {{
 *   icon: import('react').ComponentType<{ className?: string }>,
 *   term: string,
 *   variant?: 'plain' | 'chip' | 'feature',
 *   children: React.ReactNode,
 * }} props `chip` sets the icon on a small blue square beside the term and the value
 *   (a person's page); `feature` is the same on the dark feature panels (a person's banner).
 */
export function InfoRow({ icon: Icon, term, variant = 'plain', children }) {
  const look = LOOKS[variant];

  return (
    <div className={look.group}>
      <dt className={look.term}>
        {look.chip ? (
          <span aria-hidden="true" className={look.chip}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : (
          <Icon className={look.icon} aria-hidden="true" />
        )}
        {term}
      </dt>
      <dd className={look.value}>{children}</dd>
    </div>
  );
}
