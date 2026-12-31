import { Tab, TabList, TabPanel, Tabs as AriaTabs } from 'react-aria-components';
import { cn } from '@/lib/cn';
import { CONTROL_ROW } from '@/components/ui/controlSize';

// Grid columns for `fill` (Tailwind needs the whole class name).
const FILL_COLUMNS = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' };

/**
 * Tabs (react-aria): arrow keys move between them. Nurvimo's segmented-control
 * look: a bordered track with the chosen tab filled.
 * @param {{ label: string, items: { id: string, label: React.ReactNode, content: React.ReactNode }[], selectedKey?: string, onSelectionChange?: (key: string) => void, fill?: boolean }} props
 *   `fill` shares the full width between two to four tabs, their words wrapping
 *   if they must, so they all show on a small phone instead of scrolling.
 */
export function Tabs({ label, items, selectedKey, onSelectionChange, fill = false }) {
  return (
    <AriaTabs selectedKey={selectedKey} onSelectionChange={onSelectionChange ? (key) => onSelectionChange(String(key)) : undefined}>
      <TabList
        aria-label={label}
        // Many tabs on a narrow screen scroll sideways on purpose (the responsive check knows).
        data-scrolls={fill ? undefined : ''}
        className={cn(
          'mb-5 gap-1 rounded-control border border-line-strong bg-surface-muted p-1',
          fill ? cn('grid w-full', FILL_COLUMNS[items.length]) : 'inline-flex max-w-full overflow-x-auto',
        )}
      >
        {items.map((item) => (
          // `relative`: the tab holds its words for a screen reader (sr-only is placed absolutely),
          // so on a tab scrolled out of sight they scroll with it instead of widening the page.
          <Tab
            key={item.id}
            id={item.id}
            className={cn(
              `group relative flex cursor-pointer items-center rounded-inner px-3.5 text-ui font-semibold text-ink-muted outline-none transition-colors hover:text-ink data-[focus-visible]:outline-2 data-[focus-visible]:outline-focus data-[selected]:bg-action data-[selected]:text-on-action data-[selected]:shadow-sm ${CONTROL_ROW}`,
              fill ? 'justify-center px-2 py-1 text-center' : 'whitespace-nowrap',
            )}
          >
            {item.label}
          </Tab>
        ))}
      </TabList>
      {items.map((item) => (
        <TabPanel key={item.id} id={item.id} className="outline-none">
          {item.content}
        </TabPanel>
      ))}
    </AriaTabs>
  );
}
