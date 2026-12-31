import { Button } from '../Button/Button';
import { Modal } from '../Modal/Modal';

/**
 * What came of doing something to several people or things at once, when it
 * didn't work for all of them: each group under its heading, by name, with
 * why. When it worked for all, a toast is enough.
 * @param {{
 *   title: string,
 *   groups: { title: string, items: { id: string, name: string, note?: string }[] }[],
 *   isOpen: boolean,
 *   onClose: () => void,
 * }} props an empty group isn't shown
 */
export function ResultDialog({ title, groups, isOpen, onClose }) {
  return (
    <Modal title={title} isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <div className="flex flex-col gap-5">
        {groups
          .filter((group) => group.items.length > 0)
          .map((group) => (
            <section key={group.title} className="flex flex-col gap-2">
              <h3 className="text-ui font-semibold text-ink">{group.title}</h3>
              <ul className="flex flex-col divide-y divide-line rounded-control border border-line">
                {group.items.map((item) => (
                  <li key={item.id} className="flex flex-col gap-0.5 px-3 py-2 text-ui wrap-break-word text-ink">
                    {item.name}
                    {item.note && <span className="text-caption text-ink-muted">{item.note}</span>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        <Button className="sm:self-end" onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  );
}
