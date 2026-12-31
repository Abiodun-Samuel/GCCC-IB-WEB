import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, Eye } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { NotFoundState } from '@/components/ui/NotFoundState/NotFoundState';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { FormSkeleton, Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { useToast } from '@/components/ui/Toast/Toast';
import { useServices } from '@/features/services';
import { useLeaveGuard } from '@/hooks/useLeaveGuard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { isApiError } from '@/lib/api/errors';
import { couldNotLoad } from '@/lib/api/queries';
import { todayIn } from '@/lib/format/format';
import { useAddChosenPictures, useEvent, useSaveEvent } from '../api/useEvents';
import { EditorCardSkeleton } from '../components/EditorCard';
import { EventCardSkeleton } from '../components/EventCard';
import { EventDetailsCard } from '../components/EventDetailsCard';
import { EventLinksCard } from '../components/EventLinksCard';
import { EventPicturesCard } from '../components/EventPicturesCard';
import { EventPreview, EventPreviewCard } from '../components/EventPreview';
import { EventPublishPanel } from '../components/EventPublishPanel';
import { EventRegistrationCard } from '../components/EventRegistrationCard';
import { EventWhenCard } from '../components/EventWhenCard';
import { useChosenPictures } from '../hooks/useChosenPictures';
import { eventBody, eventDefaults, eventSchema } from '../utils/eventSchema';
import { notAddedMessage } from '../utils/pictures';

// The preview and the buttons sit beside the form from here; narrower, they're at its foot.
const WIDE = '(min-width: 1280px)';
const COLUMNS = 'grid grid-cols-[minmax(0,1fr)_22rem] items-start gap-6';
const SIDE = 'sticky top-24 flex flex-col gap-6';
// The bar at the form's foot reaches the page's edges, under the page's own padding (Container).
const FOOT = 'sticky bottom-0 -mx-4 flex gap-3 border-t border-line bg-canvas px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8';

/** The server's 422 on the editor's fields (`questions.N.label` and the rest); false when it isn't one. */
function showServerErrors(error, setError) {
  if (!isApiError(error)) return false;
  const entries = Object.entries(error.fieldErrors).map(([field, messages]) => [field.replace(/\.options(\.\d+)?$/, '.options_text'), messages]);
  for (const [field, messages] of entries) setError(field, { type: 'server', message: messages[0] }, { shouldFocus: true });
  return entries.length > 0;
}

/**
 * The event form (phase Q item 6): its parts as cards, the event's card as
 * people will see it beside them with who sees it and the buttons, or on a
 * narrower screen the buttons in a bar at its foot and the preview behind
 * one. A new event's pictures go up once it's saved. Leaving with changes
 * not saved asks first.
 */
function EventForm({ event, timeZone }) {
  const navigate = useNavigate();
  const toast = useToast();
  const save = useSaveEvent(event?.id);
  const addPictures = useAddChosenPictures();
  const chosen = useChosenPictures();
  const services = useServices();
  const wide = useMediaQuery(WIDE);
  const [formError, setFormError] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const methods = useForm({ resolver: zodResolver(eventSchema), defaultValues: eventDefaults(event, todayIn(timeZone)) });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = methods;
  const form = { register, control, errors };
  const guard = useLeaveGuard(isDirty || chosen.pictures.length > 0);
  const cover = event ? (event.images?.[0] ?? null) : (chosen.pictures[0]?.image ?? null);
  const submitLabel = event ? 'Save event' : 'Create event';

  const onSubmit = async (values) => {
    setFormError(null);
    let saved;
    try {
      saved = await save.mutateAsync(eventBody(values));
    } catch (error) {
      if (!showServerErrors(error, setError)) setFormError(error);
      return;
    }
    guard.allow();
    if (event) {
      toast.success('Event saved.');
      navigate(`/dashboard/events/${saved.id}`);
      return;
    }
    const failed = chosen.pictures.length > 0 ? await addPictures.mutateAsync({ eventId: saved.id, files: chosen.pictures.map((picture) => picture.file) }) : [];
    if (failed.length > 0) {
      // Its pictures are on its own form, to add the rest again.
      toast.error(notAddedMessage(failed));
      navigate(`/dashboard/events/${saved.id}/edit`, { replace: true });
      return;
    }
    toast.success('Event created.');
    navigate(`/dashboard/events/${saved.id}`, { replace: true });
  };

  const cards = (
    <div className="flex min-w-0 flex-col gap-6">
      <FormError error={formError} />
      <EventDetailsCard form={form} services={services} event={event} />
      <EventWhenCard form={methods} timeZone={timeZone} />
      <EventPicturesCard event={event} chosen={chosen} />
      <EventLinksCard form={form} />
      <EventRegistrationCard form={form} />
    </div>
  );
  const saveButton = (
    <Button type="submit" className="flex-1" loading={isSubmitting}>
      {submitLabel}
    </Button>
  );

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      {wide ? (
        <div className={COLUMNS}>
          {cards}
          <div className={SIDE}>
            <EventPreview control={control} cover={cover} timeZone={timeZone} />
            <EventPublishPanel control={control}>
              <div className="flex gap-3">
                <Button variant="secondary" className="flex-1" onClick={() => navigate(event ? `/dashboard/events/${event.id}` : '/dashboard/events')}>
                  Cancel
                </Button>
                {saveButton}
              </div>
            </EventPublishPanel>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {cards}
          <EventPublishPanel control={control} />
          <div role="group" aria-label="Save" className={FOOT}>
            <Button variant="secondary" className="flex-1" onClick={() => setPreviewing(true)}>
              <Eye className="size-4" aria-hidden="true" />
              Preview
            </Button>
            {saveButton}
          </div>
          <Modal title="Preview" isOpen={previewing} onOpenChange={setPreviewing}>
            <EventPreviewCard control={control} cover={cover} timeZone={timeZone} />
          </Modal>
        </div>
      )}
      <ConfirmDialog
        title="Leave without saving?"
        message="What you’ve changed on this event will be lost."
        confirmLabel="Leave"
        cancelLabel="Keep editing"
        tone="danger"
        isOpen={guard.asking}
        onOpenChange={(open) => !open && guard.stay()}
        onConfirm={guard.leave}
      />
    </form>
  );
}

/** The form's shape while an event loads: its five cards, and beside them the preview and the panel. */
function EditorSkeleton() {
  const wide = useMediaQuery(WIDE);
  // Details (4 fields), date and time (4, two a row), pictures, links (2, side by side), registration.
  const cards = (
    <div className="flex min-w-0 flex-col gap-6">
      <EditorCardSkeleton fields={4} />
      <EditorCardSkeleton fields={4} columns={2} />
      <EditorCardSkeleton fields={1} />
      <EditorCardSkeleton fields={2} columns={2} />
      <EditorCardSkeleton fields={1} />
    </div>
  );
  const panel = (
    <Card aria-hidden="true" data-editor-panel-skeleton="">
      <div className="mb-5 flex items-center gap-3">
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <Skeleton className="h-5 w-28" />
      </div>
      <FormSkeleton fields={2} button={false} />
    </Card>
  );
  if (!wide) {
    return (
      <div className="flex flex-col gap-6">
        {cards}
        {panel}
      </div>
    );
  }
  return (
    <div className={COLUMNS}>
      {cards}
      <div className={SIDE}>
        <div aria-hidden="true" data-editor-preview-skeleton="" className="flex flex-col gap-2">
          <Skeleton className="h-3 w-56" />
          <EventCardSkeleton />
        </div>
        {panel}
      </div>
    </div>
  );
}

/**
 * Making or changing an event (admins and super admins, item 9): its words,
 * venue, start and end, pictures, links, whether it's published and
 * featured, and its registration with its own questions.
 */
export function EventEditorPage() {
  const { id } = useParams();
  const { me } = useSession();
  const timeZone = me.church.timezone;
  const editing = Boolean(id);
  const event = useEvent(id, { enabled: editing });
  const back = editing ? { to: `/dashboard/events/${id}`, label: 'Event' } : { to: '/dashboard/events', label: 'Events' };

  if (!editing) {
    return (
      <>
        <PageHeader title="New event" icon={CalendarDays} back={back} description="The preview shows its card as people will see it in the events list." />
        <EventForm event={null} timeZone={timeZone} />
      </>
    );
  }
  if (event.isPending) {
    return (
      <>
        <PageHeader title="Edit event" icon={CalendarDays} back={back} />
        <EditorSkeleton />
      </>
    );
  }
  if (isApiError(event.error) && event.error.status === 404) {
    return <NotFoundState icon={CalendarDays} title="This event isn’t here" description="It may have been deleted." action={{ to: '/dashboard/events', label: 'All events' }} />;
  }
  if (couldNotLoad(event)) {
    return (
      <>
        <PageHeader title="Edit event" icon={CalendarDays} back={back} />
        <ErrorState error={event.error} onRetry={() => event.refetch()} />
      </>
    );
  }

  return (
    <>
      <PageHeader title={`Edit ${event.data.title}`} icon={CalendarDays} back={back} />
      <EventForm key={event.data.id} event={event.data} timeZone={timeZone} />
    </>
  );
}
