import { Ban, Church, Footprints, MapPinOff, PhoneOff, Plane } from 'lucide-react';
import { Badge } from '@/components/ui/Badge/Badge';
import { useStatusWords } from '../api/useFollowUpStatuses';

/**
 * Each built-in stop reason's tone and icon: the words always say it, the
 * icon only helps. A church's own reasons are quiet and have no icon.
 */
export const STOP_LOOKS = Object.freeze({
  just_visiting: { tone: 'neutral', icon: Footprints },
  currently_travelling: { tone: 'neutral', icon: Plane },
  moved_away: { tone: 'warning', icon: MapPinOff },
  joined_another_church: { tone: 'neutral', icon: Church },
  declined_follow_up: { tone: 'danger', icon: Ban },
  not_reachable: { tone: 'warning', icon: PhoneOff },
});

/**
 * Where someone is, in the church's words (phases C and M): their stop
 * reason when their follow-up is stopped ("Declined follow-up"), otherwise
 * their journey stage ("Contact made") in the colour the church chose.
 * @param {{ journeyStatus?: string | null, stopStatus?: string | null, size?: 'xs' | 'sm' | 'md' }} props
 */
export function StatusBadge({ journeyStatus = null, stopStatus = null, size = 'sm' }) {
  const words = useStatusWords();

  if (stopStatus) {
    const look = STOP_LOOKS[stopStatus] ?? { tone: 'neutral' };
    return (
      <Badge tone={look.tone} icon={look.icon} size={size}>
        {words.stop(stopStatus)}
      </Badge>
    );
  }

  if (!journeyStatus) return null;

  return (
    <Badge tone={words.journeyTone(journeyStatus)} size={size}>
      {words.journey(journeyStatus)}
    </Badge>
  );
}
