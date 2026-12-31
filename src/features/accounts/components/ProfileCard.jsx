import { Cake, Landmark, MapPin, MessageCircle, UserRound, Users } from 'lucide-react';
import { POSITION_LABELS } from '@/app/session';
import { InfoRow } from '@/components/ui/InfoRow/InfoRow';
import { Link } from '@/components/ui/Link/Link';
import { Panel } from '@/components/ui/Panel/Panel';
import { addressLines } from '@/lib/format/address';
import { formatBirthday } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';

const notGiven = <span className="text-ink-muted">Not given</span>;

/**
 * A Glory Team member's own details, read-only (2D item 1), a Panel of chip rows: what they fill
 * in on My profile (WhatsApp, date of birth, home address), and the units
 * they serve in with their place in each (ADR 0022).
 * @param {{ account: object, countryCode: string, unitPath?: (unitId: string) => string }} props
 *   `unitPath` links each unit to its page (for the admin, who runs the units).
 */
export function ProfileCard({ account, countryCode, unitPath }) {
  const lines = addressLines(account);

  return (
    <Panel icon={UserRound} title="Profile">
      <dl className="flex flex-col gap-3.5">
        <InfoRow variant="chip" icon={MessageCircle} term="WhatsApp">
          {account.whatsapp ? formatPhone(account.whatsapp, countryCode) : notGiven}
        </InfoRow>
        <InfoRow variant="chip" icon={Cake} term="Date of birth">
          {account.birthday ? formatBirthday(account.birthday) : notGiven}
        </InfoRow>
        <InfoRow variant="chip" icon={MapPin} term="Home address">
          {lines.length > 0
            ? lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))
            : notGiven}
        </InfoRow>
        {account.landmark && (
          <InfoRow variant="chip" icon={Landmark} term="Nearest landmark">
            {account.landmark}
          </InfoRow>
        )}
        <InfoRow variant="chip" icon={Users} term="Units">
          {account.units?.length ? (
            account.units.map((unit) => (
              <span key={unit.id} className="block">
                {unitPath ? <Link to={unitPath(unit.id)}>{unit.name}</Link> : unit.name}{' '}
                <span className="text-ink-muted">({POSITION_LABELS[unit.position] ?? unit.position})</span>
              </span>
            ))
          ) : (
            <span className="text-ink-muted">Not in a unit yet</span>
          )}
        </InfoRow>
      </dl>
    </Panel>
  );
}
