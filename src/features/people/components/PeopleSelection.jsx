import { Mail } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { SelectionBar, tickedOnPage } from '@/components/ui/SelectionBar/SelectionBar';
import { formatCount } from '@/lib/format/format';
import { composeTo, mayEmail, toSelected } from '../utils/recipients';

/**
 * The top of the First timers and Members tables (2C items 1 and 20): tick
 * everyone on the page, and once anyone is ticked, how many and what to do
 * with them: email those the viewer may, and the list's own `children`
 * (send the welcome, add to a unit; ADR 0061). `selected` maps each ticked
 * person's id to them (toSelected), across pages.
 * @param {{
 *   rows: object[],
 *   selected: Map<string, object>,
 *   onChange: (selected: Map<string, object>) => void,
 *   isSelectable?: (row: object) => boolean,
 *   children?: React.ReactNode,
 * }} props `isSelectable` as the table's: those the viewer may email, unless the list says otherwise
 */
export function PeopleSelection({ rows, selected, onChange, isSelectable = mayEmail, children }) {
  const navigate = useNavigate();
  const tickable = rows.filter(isSelectable);
  const emailable = [...selected.values()].filter((person) => person.can_email);

  const selectPage = (on) => {
    const next = new Map(selected);
    for (const row of tickable) {
      if (on) next.set(row.id, toSelected(row));
      else next.delete(row.id);
    }
    onChange(next);
  };

  return (
    <SelectionBar
      label="Selected people"
      onPage={tickedOnPage(tickable, (row) => selected.has(row.id))}
      onSelectPage={selectPage}
      selected={selected.size > 0 ? formatCount(selected.size) : null}
      onClear={() => onChange(new Map())}
    >
      {emailable.length > 0 && (
        <Button size="sm" onClick={() => composeTo(navigate, emailable)}>
          <Mail className="size-4" aria-hidden="true" />
          Send email
        </Button>
      )}
      {children}
    </SelectionBar>
  );
}
