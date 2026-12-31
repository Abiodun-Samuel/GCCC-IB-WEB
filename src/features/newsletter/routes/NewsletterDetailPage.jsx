import { Newspaper } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { useToast } from '@/components/ui/Toast/Toast';
import { EmailFormSkeleton, MessagePreviewSkeleton } from '@/features/messages';
import { errorMessage } from '@/lib/api/errorMessage';
import { couldNotLoad } from '@/lib/api/queries';
import { formatCount } from '@/lib/format/format';
import { useNewsletter, useRetryNewsletter } from '../api/useNewsletters';
import { CancelNewsletterDialog } from '../components/CancelNewsletterDialog';
import { DeleteDraftDialog } from '../components/DeleteDraftDialog';
import { NewsletterEditor } from '../components/NewsletterEditor';
import { NewsletterResults, NewsletterResultsSkeleton } from '../components/NewsletterResults';
import { SendCardSkeleton } from '../components/SendCard';
import { useDuplicate } from '../hooks/useDuplicate';
import { EDITOR_FORM, EDITOR_LAYOUT, EDITOR_PREVIEW } from '../utils/layout';
import { goesTo } from '../utils/labels';
import { NEWSLETTER_BACK, NEWSLETTER_PATH } from '../utils/paths';

const DRAFT_WORDS = 'It’s kept as a draft until you send it. Only you get a test.';

/** The page while the newsletter loads, in the shape of what the list said it is; a draft when nothing did. */
function Loading({ status = 'draft' }) {
  if (status !== 'draft') return <NewsletterResultsSkeleton counts={status !== 'scheduled'} />;
  return (
    <div className={EDITOR_LAYOUT}>
      {/* The template, then the subject with its hint. */}
      <div className={`flex flex-col gap-6 ${EDITOR_FORM}`}>
        <EmailFormSkeleton fields={[{}, { hint: true }]} />
        <SendCardSkeleton />
      </div>
      <MessagePreviewSkeleton className={EDITOR_PREVIEW} />
    </div>
  );
}

/** What can be done with a newsletter from its own page, by where it is. */
function Actions({ newsletter }) {
  const navigate = useNavigate();
  const toast = useToast();
  const duplicate = useDuplicate();
  const retry = useRetryNewsletter();
  const [open, setOpen] = useState(null);
  const { id, status, counts } = newsletter;
  const onOpenChange = (which) => (isOpen) => setOpen(isOpen ? which : null);

  if (status === 'draft') {
    return (
      <>
        <Button variant="secondary" onClick={() => setOpen('delete')}>
          Delete draft
        </Button>
        <DeleteDraftDialog newsletter={newsletter} isOpen={open === 'delete'} onOpenChange={onOpenChange('delete')} onDeleted={() => navigate(NEWSLETTER_PATH, { replace: true })} />
      </>
    );
  }

  const tryAgain = () =>
    retry.mutate(id, {
      onSuccess: () => toast.success(`Trying ${formatCount(counts.failed)} again.`),
      onError: (error) => toast.error(errorMessage(error)),
    });

  return (
    <>
      {(status === 'scheduled' || status === 'sending') && (
        <Button variant="secondary" onClick={() => setOpen('cancel')}>
          {status === 'scheduled' ? 'Back to a draft' : 'Stop sending'}
        </Button>
      )}
      <Button variant="secondary" onClick={() => duplicate.start(id)} loading={duplicate.isPending}>
        Duplicate
      </Button>
      {counts.failed > 0 && (status === 'sending' || status === 'sent') && (
        <Button onClick={tryAgain} loading={retry.isPending}>
          Try the failed ones again
        </Button>
      )}
      <CancelNewsletterDialog newsletter={newsletter} isOpen={open === 'cancel'} onOpenChange={onOpenChange('cancel')} />
    </>
  );
}

/** Writing a new newsletter (ADR 0067). */
export function NewNewsletterPage() {
  return (
    <>
      <PageHeader title="Write a newsletter" icon={Newspaper} back={NEWSLETTER_BACK} description={DRAFT_WORDS} />
      <NewsletterEditor />
    </>
  );
}

function OneNewsletter({ id }) {
  const { state } = useLocation();
  const newsletter = useNewsletter(id);

  if (newsletter.isPending || couldNotLoad(newsletter)) {
    return (
      <>
        <PageHeader title="Newsletter" icon={Newspaper} back={NEWSLETTER_BACK} />
        {newsletter.isPending ? <Loading status={state?.status} /> : <ErrorState error={newsletter.error} onRetry={() => newsletter.refetch()} />}
      </>
    );
  }

  const { data } = newsletter;
  const draft = data.status === 'draft';
  return (
    <>
      <PageHeader
        title={draft ? 'Edit newsletter' : data.subject}
        icon={Newspaper}
        back={NEWSLETTER_BACK}
        description={draft ? DRAFT_WORDS : [`To ${goesTo(data.audience)}.`, data.created_by && `Written by ${data.created_by.name}.`].filter(Boolean).join(' ')}
        actions={<Actions newsletter={data} />}
      />
      {draft ? <NewsletterEditor newsletter={data} /> : <NewsletterResults newsletter={data} />}
    </>
  );
}

/** One newsletter (ADR 0067): its editor while it's a draft, then how it's going and how it went. */
export function NewsletterDetailPage() {
  const { id } = useParams();
  return <OneNewsletter key={id} id={id} />;
}
