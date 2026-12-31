import { Mailbox } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { useNewsletterOverview } from '../api/useNewsletters';
import { NewsletterSettings } from '../components/NewsletterSettings';

/**
 * Settings → Newsletter settings (owner, 2026-12-31, ADR 0069): what the
 * newsletter's own Settings tab has, where the church's other settings are.
 */
export function NewsletterSettingsPage() {
  const overview = useNewsletterOverview();
  return (
    <>
      <PageHeader title="Newsletter settings" icon={Mailbox} description="Where newsletters leave from, addresses that don’t work, and the link for signing up." />
      <NewsletterSettings overview={overview} />
    </>
  );
}
