import { useId } from 'react';
import { useLocation } from 'react-router';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { buttonClasses } from '@/components/ui/Button/Button';
import { Link } from '@/components/ui/Link/Link';
import { SocialIcon } from '@/components/ui/SocialIcon/SocialIcon';
import { useFirstTimerForm } from '../api/useFirstTimerForm';

/**
 * The church's website and social links, to follow after the form (2C item
 * 10). Each opens in a new tab, so the thanks (and the form for the next
 * person) stays. Nothing when the church has none.
 * @param {{ links: { network: string, label: string, url: string }[] }} props
 */
function StayConnected({ links }) {
  const headingId = useId();
  if (links.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="mt-6 border-t border-line pt-6">
      <h2 id={headingId} className="text-section font-semibold text-ink">
        Stay connected
      </h2>
      <p className="mt-1 text-caption text-ink-muted">Follow us to see what’s coming up.</p>
      <ul className="mt-4 flex flex-wrap gap-3">
        {links.map((link) => (
          <li key={link.network}>
            <a href={link.url} target="_blank" rel="noopener noreferrer" className={buttonClasses('secondary', 'md')}>
              <SocialIcon network={link.network} className="size-4" />
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * After the first-timer form: thanks by first name, the church's links to
 * follow, and the form again for the next person (a church tablet passed
 * along the row). The links come from the form's own data, already loaded.
 */
export function FirstTimerThanksPage() {
  const { state } = useLocation();
  const form = useFirstTimerForm();
  const message =
    state?.firstName && state?.churchName
      ? `Thank you, ${state.firstName}. Someone from ${state.churchName} will be in touch soon.`
      : 'Thank you. Someone from the church will be in touch soon.';

  return (
    <AuthCard title="Thank you" footer={<Link to="/first-timer">Fill it in for someone else</Link>}>
      <p className="text-ui text-ink-muted">{message}</p>
      <StayConnected links={form.data?.church.links ?? []} />
    </AuthCard>
  );
}
