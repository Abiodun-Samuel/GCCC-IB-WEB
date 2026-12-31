import { Settings2 } from 'lucide-react';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { CONTROL_ROW } from '@/components/ui/controlSize';

const LINKS = [
  // Accounts are on Members (phase O).
  ['Who signs in', '/dashboard/members?account=active'],
  ['Church details', '/dashboard/settings/church'],
  ['Notification settings', '/dashboard/settings/notifications'],
  ['Services', '/dashboard/services'],
  ['First-timer form', '/dashboard/settings/first-timer-form'],
];

/** Where admins and super admins run the church from (phase F, spec 12: "accounts and roles … settings"; accounts on Members since phase O). */
export function RunTheChurchPanel() {
  return (
    <Panel icon={Settings2} title="Run the church">
      <ul className="flex flex-col">
        {LINKS.map(([label, to]) => (
          <li key={to} className="border-t border-line first:border-t-0">
            <Link to={to} className={`flex items-center text-ui ${CONTROL_ROW}`}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
