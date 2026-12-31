import { usePageHeading } from '@/hooks/usePageHeading';
import { greetingFor } from '@/lib/format/format';

/**
 * A home page's heading: "Good morning, Ada" by the viewer's local time, with
 * a line under it. It is the page's h1, names the tab "Home", and takes focus
 * like PageHeader does.
 * @param {{ firstName: string, subtitle: React.ReactNode }} props `firstName` as the person gave it (firstNameOf).
 */
export function Greeting({ firstName, subtitle }) {
  const heading = usePageHeading('Home');

  return (
    <div className="flex flex-col gap-1">
      <h1 ref={heading} tabIndex={-1} className="text-title font-bold tracking-tight wrap-break-word text-ink outline-none">
        Good {greetingFor(new Date())}, {firstName}
      </h1>
      <p className="text-ui text-ink-muted">{subtitle}</p>
    </div>
  );
}
