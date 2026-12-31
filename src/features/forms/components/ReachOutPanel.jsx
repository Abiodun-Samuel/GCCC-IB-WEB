import { MessagesSquare } from 'lucide-react';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { FORM_LINKS } from '../utils/formKinds';
import { CONTROL_ROW } from '@/components/ui/controlSize';

/**
 * The church's forms from every Home (owner, 2026-12-11, item 11: "display
 * the form quick links in all user dashboards"): a question, a prayer
 * request or a testimony, each opening its own form.
 */
export function ReachOutPanel() {
  return (
    <Panel icon={MessagesSquare} title="Reach out" description="Ask a question, send a prayer request or share what God has done.">
      <ul className="grid gap-x-6 sm:grid-cols-3">
        {FORM_LINKS.map(({ kind, label, icon: Icon, to }) => (
          <li key={kind} className="border-t border-line first:border-t-0 sm:border-t-0">
            <Link to={to} className={`flex items-center gap-2 text-ui ${CONTROL_ROW}`}>
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
