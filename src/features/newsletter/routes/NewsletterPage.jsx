import { Newspaper } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useSession } from '@/app/session';
import { Card } from '@/components/ui/Card/Card';
import { CompactStats, CompactStatsSkeleton } from '@/components/ui/CompactStats/CompactStats';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { couldNotLoad } from '@/lib/api/queries';
import { formatCount } from '@/lib/format/format';
import { useNewsletterOverview } from '../api/useNewsletters';
import { MailboxStrip } from '../components/MailboxStrip';
import { NewsletterList } from '../components/NewsletterList';
import { NewsletterSettings } from '../components/NewsletterSettings';
import { SubscribersPanel } from '../components/SubscribersPanel';
import { ADD_SUBSCRIBERS_PATH, NEW_NEWSLETTER_PATH } from '../utils/paths';

const TABS = [
  { id: 'newsletters', label: 'Newsletters' },
  { id: 'subscribers', label: 'Subscribers' },
  { id: 'settings', label: 'Settings' },
];
const NUMBERS_GRID = 'grid-cols-2 lg:grid-cols-4';

/** How many are on the list, and how many newsletters can still go today. */
function Numbers({ overview }) {
  if (couldNotLoad(overview)) return <ErrorState error={overview.error} onRetry={() => overview.refetch()} />;
  if (overview.isPending) {
    return (
      <Card>
        <CompactStatsSkeleton count={4} className={NUMBERS_GRID} />
      </Card>
    );
  }

  const { subscribers, mailbox } = overview.data;
  return (
    <Card>
      <CompactStats
        label="The newsletter’s numbers"
        className={NUMBERS_GRID}
        stats={[
          { label: 'Subscribers', value: formatCount(subscribers.subscribed) },
          { label: 'Not confirmed yet', value: formatCount(subscribers.pending) },
          { label: 'Unsubscribed', value: formatCount(subscribers.unsubscribed) },
          { label: 'Can go today', value: formatCount(mailbox.ready ? mailbox.left_today : 0) },
        ]}
      />
    </Card>
  );
}

/**
 * The church's newsletter (owner, 2026-12-30, ADR 0067), for admins and
 * super admins: what was written, sent or waits; who gets it; and the
 * mailbox it leaves from, which only super admins change.
 */
export function NewsletterPage() {
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const overview = useNewsletterOverview();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((item) => item.id === params.get('tab')) ? params.get('tab') : TABS[0].id;

  const setStatus = (status) => setParams({ tab: 'subscribers', ...(status === 'all' ? {} : { status }) }, { replace: true });
  // Only the open tab's panel is drawn.
  const content = {
    newsletters: <NewsletterList timeZone={timeZone} />,
    subscribers: <SubscribersPanel overview={overview} status={params.get('status')} onStatus={setStatus} timeZone={timeZone} />,
    settings: <NewsletterSettings overview={overview} />,
  };

  return (
    <>
      <PageHeader
        title="Newsletter"
        icon={Newspaper}
        description="News for whoever signed up for it, and for groups in the church."
        actions={
          <>
            <Link to={ADD_SUBSCRIBERS_PATH} variant="button" buttonVariant="secondary">
              Add subscribers
            </Link>
            <Link to={NEW_NEWSLETTER_PATH} variant="button">
              Write a newsletter
            </Link>
          </>
        }
      />
      <div className="mb-6 flex flex-col gap-5">
        <MailboxStrip mailbox={overview.data?.mailbox} />
        <Numbers overview={overview} />
      </div>
      <Tabs
        label="The newsletter"
        selectedKey={tab}
        onSelectionChange={(key) => setParams(key === TABS[0].id ? {} : { tab: key }, { replace: true })}
        items={TABS.map((item) => ({ ...item, content: content[item.id] }))}
      />
    </>
  );
}
