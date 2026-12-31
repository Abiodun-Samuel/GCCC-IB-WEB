import { useSearchParams } from 'react-router';
import { AuthCard } from '@/components/ui/AuthCard/AuthCard';
import { Button } from '@/components/ui/Button/Button';
import { FormError } from '@/components/ui/FormError/FormError';
import { Link } from '@/components/ui/Link/Link';
import { isApiError } from '@/lib/api/errors';
import { useConfirmNewsletter } from '../api/useNewsletterSignUp';
import { SIGN_UP_PATH } from '../utils/paths';

/**
 * Where a sign-up's "Confirm" link goes (ADR 0067): no sign-in, the link's
 * token is the permission. It waits for a press, as a mail scanner opens
 * links too, then subscribes them.
 */
export function ConfirmNewsletterPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const confirm = useConfirmNewsletter();

  if (!token || (isApiError(confirm.error) && confirm.error.status === 404)) {
    return (
      <AuthCard title="This link doesn’t work" description="It works for 7 days, and may have been cut short. You can sign up again on our website.">
        <Link to={SIGN_UP_PATH} variant="button">
          Sign up again
        </Link>
      </AuthCard>
    );
  }
  if (confirm.isSuccess) {
    return (
      <AuthCard
        title="You’re subscribed"
        description={`${confirm.data.church_name}’s next newsletter will come to your inbox. Every one has a link to unsubscribe.`}
      >
        {/* Gmail chooses the tab, and learns from where each reader moves it (owner, 2026-12-31). */}
        <p className="mb-6 text-ui text-ink">Using Gmail? If you find it under Promotions, move it to Primary, so you don’t miss the next one.</p>
        <Link to="/" variant="button">
          Visit our website
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Confirm your subscription" description="You asked for our church’s newsletter at this email address. If it wasn’t you, close this page and nothing happens.">
      <div className="flex flex-col gap-4">
        <FormError error={confirm.error} />
        <Button onClick={() => confirm.mutate(token)} loading={confirm.isPending} className="w-full">
          Yes, subscribe me
        </Button>
      </div>
    </AuthCard>
  );
}
