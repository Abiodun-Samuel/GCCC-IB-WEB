import { Cake } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { TabLabel } from '@/components/ui/Tabs/TabLabel';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { useWaitingPersonalEmails } from '../api/useBirthdays';
import { BirthdaysTab } from '../components/BirthdaysTab';
import { PersonalEmailsTab } from '../components/PersonalEmailsTab';

const PERSONAL = 'personal';

/**
 * Birthdays (phase Q item 3; ADR 0059; whoever works with people): the
 * birthdays of a month or the days ahead among the people the viewer may
 * email, with the email each gets on the day, and every personal one
 * written in place of the general greeting, whose tab says how many wait
 * (ADR 0061). Each tab keeps its own filters in the address, so changing tab
 * starts it afresh.
 */
export function BirthdaysPage() {
  const [params, setParams] = useSearchParams();
  const waiting = useWaitingPersonalEmails();

  return (
    <>
      <PageHeader
        title="Birthdays"
        icon={Cake}
        description="Who has a birthday, and the email each gets on the day. Write a personal one to send in place of the general greeting."
      />
      <Tabs
        label="Birthdays or personal emails"
        selectedKey={params.get('tab') === PERSONAL ? PERSONAL : 'birthdays'}
        onSelectionChange={(key) => setParams(key === PERSONAL ? { tab: PERSONAL } : {}, { replace: true })}
        items={[
          { id: 'birthdays', label: 'Birthdays', content: <BirthdaysTab /> },
          { id: PERSONAL, label: <TabLabel label="Personal emails" count={waiting.data} noun="waiting" />, content: <PersonalEmailsTab /> },
        ]}
      />
    </>
  );
}
