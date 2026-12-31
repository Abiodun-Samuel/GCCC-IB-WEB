import {
  CalendarClock,
  CircleCheck,
  Inbox,
  Mail,
  Megaphone,
  MessageCircle,
  MessageSquareText,
  Phone,
  Reply,
  RotateCcw,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { runsChurch, useSession } from '@/app/session';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { NotFoundState } from '@/components/ui/NotFoundState/NotFoundState';
import { PageBanner, PageBannerSkeleton } from '@/components/ui/PageBanner/PageBanner';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Panel } from '@/components/ui/Panel/Panel';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { emailUrl } from '@/lib/format/emailLinks';
import { formatDateTime } from '@/lib/format/format';
import { formatPhone } from '@/lib/format/phone';
import { whatsAppUrl } from '@/lib/format/phoneLinks';
import { useFormResponse, useSetFormStatus } from '../api/useFormResponses';
import { DeleteFormsDialog } from '../components/DeleteFormsDialog';
import { FormStatusBadges } from '../components/FormStatusBadges';
import { kindIcon, kindLabel } from '../utils/labels';

const BACK = { to: '/dashboard/form-responses', label: 'Form responses' };
/** The page's column: the banner and each part under it, spaced as on a person's page (design A). */
const PAGE = 'flex flex-col gap-6';

const SUBTITLE = 'Form response';

/** The banner's facts (design A), shared with its skeleton; a testimony adds whether they'd share it, a contact message their email. */
const FACTS = Object.freeze([
  { key: 'from', icon: UserRound, term: 'From' },
  { key: 'phone', icon: Phone, term: 'Phone' },
  { key: 'sent', icon: CalendarClock, term: 'Sent' },
]);
const EMAIL = { key: 'email', icon: Mail, term: 'Email' };
const SHARE = { key: 'share', icon: Megaphone, term: 'Share it in church' };

function formFacts(form, timeZone, countryCode) {
  const [from, phone, sent] = FACTS;
  return [
    { ...from, value: form.name },
    form.email && { ...EMAIL, value: form.email },
    form.phone && { ...phone, value: formatPhone(form.phone, countryCode) },
    { ...sent, value: formatDateTime(form.created_at, timeZone) },
    form.kind === 'testimony' && {
      ...SHARE,
      value: form.wants_to_share ? 'Yes, they’d like to share it in church' : 'No, they’d rather not',
    },
  ].filter(Boolean);
}

/** Its state, and once done, who did it and when. */
function FormLabels({ form, timeZone }) {
  return (
    <>
      <FormStatusBadges status={form.status} wantsToShare={null} size="md" />
      {form.status === 'done' && form.handled_at && (
        <span className="self-center text-caption text-on-feature-muted">
          {`Done by ${form.handled_by?.name ?? 'someone no longer here'}, ${formatDateTime(form.handled_at, timeZone)}`}
        </span>
      )}
    </>
  );
}

/** Mark as done or Reopen, then the ways to reach them (an email for a contact message, a phone if they gave one), then Delete for admins. */
function FormActions({ form, phone, onSetTo, setting, onDelete }) {
  return (
    <>
      {form.status === 'done' ? (
        <Button variant="feature-outline" onClick={() => onSetTo('open')} loading={setting}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Reopen
        </Button>
      ) : (
        <Button variant="feature" onClick={() => onSetTo('done')} loading={setting}>
          <CircleCheck className="size-4" aria-hidden="true" />
          Mark as done
        </Button>
      )}
      {form.email && (
        <a
          href={emailUrl(form.email, `Re: ${form.subject}`)}
          aria-label={`Reply by email to ${form.first_name}`}
          className={buttonClasses('feature-outline', 'md')}
        >
          <Reply className="size-4" aria-hidden="true" />
          Reply by email
        </a>
      )}
      {form.phone && (
        <>
          <a
            href={`tel:${form.phone}`}
            aria-label={`Call ${phone}`}
            className={buttonClasses('feature-outline', 'md')}
          >
            <Phone className="size-4" aria-hidden="true" />
            Call
          </a>
          <a
            href={whatsAppUrl(form.phone)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp ${form.first_name}`}
            className={buttonClasses('feature-outline', 'md')}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            WhatsApp
          </a>
        </>
      )}
      {onDelete && (
        <Button variant="feature-outline" onClick={onDelete}>
          <Trash2 className="size-4" aria-hidden="true" />
          Delete
        </Button>
      )}
    </>
  );
}

/** The page's shape while it loads: the banner (Mark as done, Call, WhatsApp, and Delete for admins), then the message. */
function Loading({ admin }) {
  return (
    <div className={PAGE}>
      <PageBannerSkeleton
        title="Form"
        subtitle={SUBTITLE}
        icon={Inbox}
        labels={1}
        actions={['w-36', 'w-20', 'w-28', ...(admin ? ['w-24'] : [])]}
        facts={FACTS}
        back={BACK}
      />
      <div aria-hidden="true">
        <Panel icon={MessageSquareText} title="Message">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-4 w-full max-w-lg" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function FormNotFound() {
  return (
    <NotFoundState
      icon={Inbox}
      title="This form isn’t here"
      description="It may have been deleted."
      action={{ to: '/dashboard/form-responses', label: 'All form responses' }}
    />
  );
}

/**
 * One of the website's forms in full (phase I), for admins and whoever is
 * chosen to hear of its kind (phase Q): a banner (design A) with who sent it,
 * its state, how to call or WhatsApp them and when it came, then the whole
 * message. Marked done (or open again) from here, and deleted by admins.
 */
export function FormResponsePage() {
  const { id } = useParams();
  const { me } = useSession();
  const admin = runsChurch(me);
  const navigate = useNavigate();
  const toast = useToast();
  const form = useFormResponse(id);
  const status = useSetFormStatus();
  const [deleting, setDeleting] = useState(false);

  if (form.isPending) return <Loading admin={admin} />;
  if (isApiError(form.error) && form.error.status === 404) return <FormNotFound />;
  if (couldNotLoad(form)) {
    return (
      <>
        <PageHeader title="Form" icon={Inbox} back={BACK} />
        <ErrorState error={form.error} onRetry={() => form.refetch()} />
      </>
    );
  }

  const data = form.data;
  const { timezone: timeZone, country_code: countryCode } = me.church;
  const setTo = (to) =>
    status.mutate(
      { ids: [data.id], status: to },
      {
        onSuccess: () => toast.success(to === 'done' ? 'Marked done.' : 'Open again.'),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <div className={PAGE}>
      <PageBanner
        title={`${kindLabel(data.kind)} from ${data.name}`}
        subtitle={SUBTITLE}
        icon={kindIcon(data.kind)}
        labels={<FormLabels form={data} timeZone={timeZone} />}
        actions={
          <FormActions
            form={data}
            phone={data.phone && formatPhone(data.phone, countryCode)}
            onSetTo={setTo}
            setting={status.isPending}
            onDelete={admin ? () => setDeleting(true) : undefined}
          />
        }
        facts={formFacts(data, timeZone, countryCode)}
        back={BACK}
      />
      <Panel icon={MessageSquareText} title="Message">
        {data.subject && <p className="mb-3 text-section font-semibold text-ink wrap-anywhere">{data.subject}</p>}
        <p className="text-section whitespace-pre-wrap text-ink wrap-break-word">{data.message}</p>
      </Panel>
      <DeleteFormsDialog
        ids={[data.id]}
        isOpen={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => navigate('/dashboard/form-responses', { replace: true })}
      />
    </div>
  );
}
