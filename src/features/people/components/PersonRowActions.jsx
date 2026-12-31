import { ExternalLink, HandHeart, Mail, UserRoundCog } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { personPath } from '../utils/paths';
import { composeTo } from '../utils/recipients';
import { ReassignDialog } from './ReassignDialog';
import { WelcomeEmailDialog } from './WelcomeEmailDialog';

/**
 * A First timers row's actions (2C items 1 and 20): open the person, email
 * someone open with an address, send them their welcome email (ADR 0061), and
 * for leaders reassign them without leaving the list. `listPath` is where the person page's back link returns to.
 * @param {{ person: object, isLeader: boolean, listPath: string }} props
 */
export function PersonRowActions({ person, isLeader, listPath }) {
  const navigate = useNavigate();
  const [reassigning, setReassigning] = useState(false);
  const [welcoming, setWelcoming] = useState(false);
  const items = [
    {
      id: 'open',
      label: 'Open',
      icon: ExternalLink,
      onAction: () => navigate(personPath(person), { state: { from: listPath } }),
    },
    person.can?.email &&
      person.has_email &&
      person.stop_status !== 'declined_follow_up' && {
        id: 'email',
        label: 'Send email',
        icon: Mail,
        onAction: () => composeTo(navigate, [person]),
      },
    person.can?.welcome_email && {
      id: 'welcome',
      label: 'Send welcome email',
      icon: HandHeart,
      onAction: () => setWelcoming(true),
    },
    isLeader && {
      id: 'reassign',
      label: 'Reassign',
      icon: UserRoundCog,
      onAction: () => setReassigning(true),
    },
  ].filter(Boolean);

  return (
    <>
      <RowActions label={`Actions for ${person.name}`} items={items} />
      <WelcomeEmailDialog people={[person]} isOpen={welcoming} onClose={() => setWelcoming(false)} />
      {reassigning && <ReassignDialog person={person} onClose={() => setReassigning(false)} />}
    </>
  );
}
