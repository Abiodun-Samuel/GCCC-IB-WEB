import { useState } from 'react';
import { useSession } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { CopyField } from '@/components/ui/CopyField/CopyField';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { formatDateTime } from '@/lib/format/format';
import { useMakeReportsKey } from '../api/useEmailSettings';
import { REPORTS_KEY_NAME } from '../utils/reports';
import { ReportsKeyDialog } from './ReportsKeyDialog';
import { SetUpState, SetUpStateSkeleton } from './SetUpState';

/** Whether they arrive: not set up, waiting for the first, or when the last came. */
function ReportsState({ reports, timeZone }) {
  return (
    <SetUpState isSetUp={reports.set_up}>
      {reports.last_at
        ? `Last report received ${formatDateTime(reports.last_at, timeZone)}.`
        : reports.set_up && 'No report received yet: the first shows here once ZeptoMail sends it.'}
    </SetUpState>
  );
}

/** Making the key, and what to do with it in ZeptoMail (its words: https://www.zoho.com/zeptomail/help/webhooks.html). */
function SetUpSteps({ reports }) {
  const toast = useToast();
  const make = useMakeReportsKey();
  const [asking, setAsking] = useState(false);
  const [key, setKey] = useState(null);

  const makeKey = async () => {
    try {
      setKey((await make.mutateAsync()).key);
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
  };

  return (
    <>
      <ol aria-label="Setting up the reports" className="flex list-decimal flex-col gap-3 pl-5 text-ui text-ink marker:text-ink-muted">
        <li>Make a key here, and copy it: it shows once.</li>
        <li>
          In ZeptoMail, open the church’s Agent and its Webhooks tab, and add a webhook with this address.
          <div className="mt-2">
            <CopyField label="Webhook address" value={reports.address} />
          </div>
        </li>
        <li>Under Authorization key type {REPORTS_KEY_NAME}, and under Key value paste the key. Then choose Verify.</li>
        <li>Tick Open, Click, Soft bounces, Hard bounces and Feedback loop, then save the webhook.</li>
        <li>
          Choose Send Test in ZeptoMail, then reload this page: the last report’s time should be just now. If it’s older or missing, make a
          new key here and paste it there again.
        </li>
      </ol>
      <div>
        <Button
          variant={reports.set_up ? 'secondary' : 'primary'}
          loading={make.isPending && !asking}
          onClick={() => (reports.set_up ? setAsking(true) : makeKey().catch(() => {}))}
        >
          {reports.set_up ? 'Make a new key' : 'Make a key'}
        </Button>
      </div>
      <ConfirmDialog
        isOpen={asking}
        onOpenChange={setAsking}
        title="Make a new key?"
        message="The one in use stops working at once, so no report is taken until ZeptoMail has the new one."
        confirmLabel="Make a new key"
        onConfirm={makeKey}
      />
      {key && <ReportsKeyDialog reportsKey={key} onClose={() => setKey(null)} />}
    </>
  );
}

/**
 * ZeptoMail's reports of bounces, spam complaints, opens and clicks (ADR
 * 0052, ADR 0059): whether they arrive, and for super admins the key and the
 * steps that set them up.
 * @param {{ settings: { service: string, can_change: boolean, reports: { set_up: boolean, address: string, reachable: boolean, last_at: string | null } } }} props
 */
export function ReportsPanel({ settings }) {
  const { me } = useSession();
  const { reports } = settings;

  if (settings.service !== 'zeptomail') {
    return (
      <Card>
        <p className="text-ui text-ink-muted">The church’s emails aren’t going through ZeptoMail here, so there are no reports to receive.</p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-5">
      <ReportsState reports={reports} timeZone={me.church.timezone} />
      {!reports.reachable && (
        <Alert variant="info" title="ZeptoMail can’t reach this copy of the app">
          Its address isn’t on the internet over https. Set the reports up on the live app.
        </Alert>
      )}
      {settings.can_change ? (
        <SetUpSteps reports={reports} />
      ) : (
        !reports.set_up && <p className="text-ui text-ink-muted">A super admin sets them up here.</p>
      )}
    </Card>
  );
}

/** The panel while the page loads: its state's line. */
export function ReportsPanelSkeleton() {
  return (
    <Card aria-hidden="true">
      <SetUpStateSkeleton />
    </Card>
  );
}
