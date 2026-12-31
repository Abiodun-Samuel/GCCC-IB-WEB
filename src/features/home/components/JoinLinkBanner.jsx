import { Copy, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button/Button';
import { FeatureBanner } from '@/components/ui/FeatureBanner/FeatureBanner';
import { Link } from '@/components/ui/Link/Link';
import { useToast } from '@/components/ui/Toast/Toast';
import { useJoinLink } from '@/features/join-requests';

/**
 * "Share your join link", at the top of a church leader's home page: copies
 * the church's join link, or opens Join requests.
 * @param {{ churchName: string }} props
 */
export function JoinLinkBanner({ churchName }) {
  const toast = useToast();
  const link = useJoinLink();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.data.url);
      toast.success('Join link copied');
    } catch {
      toast.error('Couldn’t copy the link. Open Join requests to copy it.');
    }
  };

  return (
    <FeatureBanner
      icon={Sparkles}
      eyebrow="Follow-up team"
      title="Share your join link"
      description={`Anyone who opens it can ask to join the follow-up team at ${churchName}. You approve each request.`}
      actions={
        <>
          {link.isError ? (
            // Say why there's nothing to copy, rather than leave a button that never wakes up.
            <span className="flex flex-wrap items-center gap-3">
              <span className="text-ui text-on-feature-muted">We couldn’t load your join link.</span>
              <Button variant="feature" loading={link.isFetching} onClick={() => link.refetch()}>
                Try again
              </Button>
            </span>
          ) : (
            <Button variant="feature" disabled={!link.data?.url} onClick={copy}>
              <Copy className="size-4" aria-hidden="true" />
              Copy join link
            </Button>
          )}
          <Link to="/dashboard/join-requests" variant="button" buttonVariant="feature-outline">
            Join requests
          </Link>
        </>
      }
    />
  );
}
