import { Ellipsis } from 'lucide-react';
import { buttonClasses } from '../Button/Button';
import { DropdownMenu } from '../DropdownMenu/DropdownMenu';

/**
 * A table row's actions (2C item 20): a small ⋯ button that opens a menu.
 * Nothing when the row has no actions.
 * @param {{
 *   label: string,
 *   items?: import('../DropdownMenu/DropdownMenu').MenuAction[],
 *   sections?: { id: string, title: string, items: import('../DropdownMenu/DropdownMenu').MenuAction[] }[],
 * }} props `label` names the button for its row ("Actions for Ada Okafor").
 *   Give `items`, or `sections` for many actions in titled groups (empty ones are left out).
 */
export function RowActions({ label, items = [], sections }) {
  const count = sections ? sections.reduce((total, section) => total + section.items.length, 0) : items.length;
  if (count === 0) return null;

  return (
    <DropdownMenu
      trigger={<Ellipsis className="size-5" aria-hidden="true" />}
      triggerLabel={label}
      items={items}
      sections={sections}
      triggerClassName={buttonClasses('ghost', 'sm')}
    />
  );
}
