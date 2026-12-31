import { Label, ProgressBar as AriaProgressBar } from 'react-aria-components';
import { cn } from '@/lib/cn';

/**
 * How far along something is, such as a form's steps (react-aria): the label
 * above ("Step 2 of 4"), then a thin track filled to the value. Named by the
 * label for assistive technology. Width changes ease, but not for people who
 * ask for reduced motion.
 * @param {{ label: string, value: number, max: number, className?: string }} props
 */
export function ProgressBar({ label, value, max, className }) {
  return (
    <AriaProgressBar value={value} minValue={0} maxValue={max} className={cn('flex flex-col gap-1.5', className)}>
      {({ percentage }) => (
        <>
          <Label className="text-caption font-medium text-ink-muted">{label}</Label>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              data-fill=""
              className="h-full rounded-full bg-action transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </>
      )}
    </AriaProgressBar>
  );
}
