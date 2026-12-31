import { Link } from '@/components/ui/Link/Link';
import { PRIVACY_PATH } from '../utils/path';

/**
 * The line a public form ends with (phase P): how the details are used, on
 * the privacy page, in a tab of its own so a half-filled form is never lost.
 */
export function PrivacyLink() {
  return (
    <p className="text-caption">
      <Link to={PRIVACY_PATH} target="_blank">
        How we use your details <span className="sr-only">(opens in a new tab)</span>
      </Link>
    </p>
  );
}
