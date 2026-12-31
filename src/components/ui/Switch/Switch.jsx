import { useId } from 'react';
import { Switch as AriaSwitch } from 'react-aria-components';
import { CONTROL_ROW } from '@/components/ui/controlSize';

/**
 * An on/off switch with its label, and a line under it that says what it
 * does when the label alone doesn't.
 * @param {{ label: string, description?: string, isSelected: boolean, onChange: (selected: boolean) => void, isDisabled?: boolean }} props
 *   `description`: read out as the switch's description, not its name
 */
export function Switch({ label, description, isSelected, onChange, isDisabled = false }) {
  const descriptionId = useId();
  const control = (
    <AriaSwitch
      isSelected={isSelected}
      onChange={onChange}
      isDisabled={isDisabled}
      aria-describedby={description ? descriptionId : undefined}
      className={`group flex cursor-pointer items-center gap-3 text-ui text-ink data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60 ${CONTROL_ROW}`}
    >
      <span
        className="flex h-6 w-11 shrink-0 items-center rounded-full bg-line-strong p-0.5 transition-colors group-data-[selected]:bg-action group-data-[focus-visible]:outline-2 group-data-[focus-visible]:outline-offset-1 group-data-[focus-visible]:outline-focus"
        aria-hidden="true"
      >
        <span className="size-5 rounded-full bg-surface shadow transition-transform group-data-[selected]:translate-x-5" />
      </span>
      {label}
    </AriaSwitch>
  );
  if (!description) return control;

  return (
    <div className="flex flex-col">
      {control}
      {/* Lined up under the label, past the track and its gap. */}
      <p id={descriptionId} className="pl-14 text-caption text-ink-muted">
        {description}
      </p>
    </div>
  );
}
