import { Avatar } from '@/components/ui/Avatar/Avatar';
import { Modal } from '@/components/ui/Modal/Modal';

/**
 * Everyone in a group conversation. Mount it only while it's open.
 * @param {{ name: string, people: { id: string, name: string, avatar_url: string | null, me: boolean }[], onClose: () => void }} props
 */
export function PeopleDialog({ name, people, onClose }) {
  return (
    <Modal title={`People in ${name}`} isOpen onOpenChange={(isOpen) => !isOpen && onClose()}>
      <ul className="flex flex-col gap-3">
        {people.map((person) => (
          <li key={person.id} className="flex items-center gap-3 text-ui text-ink">
            <Avatar name={person.name} src={person.avatar_url} size="sm" />
            <span className="min-w-0 break-words">
              {person.name}
              {person.me && ' (you)'}
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
