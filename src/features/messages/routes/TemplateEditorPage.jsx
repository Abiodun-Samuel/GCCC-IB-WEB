import { zodResolver } from '@hookform/resolvers/zod';
import { Braces, FileSearch, FileText } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { Button } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { EmptyState } from '@/components/ui/EmptyState/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState/ErrorState';
import { TextField } from '@/components/ui/FormControls/FormControls';
import { FormError } from '@/components/ui/FormError/FormError';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { Panel } from '@/components/ui/Panel/Panel';
import { RichTextEditor } from '@/components/ui/RichTextEditor/RichTextEditor';
import { useToast } from '@/components/ui/Toast/Toast';
import { couldNotLoad } from '@/lib/api/queries';
import { applyServerErrors } from '@/lib/forms/forms';
import { useMessageTemplates, useSaveMessageTemplate } from '../api/useMessages';
import { DeleteTemplateDialog } from '../components/DeleteTemplateDialog';
import { EmailFormSkeleton } from '../components/EmailFormSkeleton';
import { useEditorImages } from '../hooks/useEditorImages';
import { NAME_MAX, SUBJECT_MAX, TEMPLATE_FIELDS, templateSchema } from '../utils/messageSchema';
import { PLACEHOLDERS, placeholdersFor } from '../utils/placeholders';

const TEMPLATES = '/dashboard/messages?tab=templates';
const BACK = { to: TEMPLATES, label: 'Templates' };
const LAYOUT = 'grid items-start gap-6 xl:grid-cols-3';
const BLANK = { name: '', subject: '', body_html: '<p></p>' };

/** What each placeholder becomes, beside the form. */
/** @param {{ placeholders: { value: string, label: string }[] }} props */
function PlaceholderHelp({ placeholders }) {
  return (
    <Panel icon={Braces} title="Placeholders" description="Each is filled in for the person who gets the email.">
      <dl className="flex flex-col gap-3">
        {placeholders.map((placeholder) => (
          <div key={placeholder.value} className="flex flex-col gap-0.5">
            <dt className="text-ui font-medium text-ink">{placeholder.value}</dt>
            <dd className="text-caption text-ink-muted">{placeholder.label}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function TemplateForm({ template }) {
  const navigate = useNavigate();
  const toast = useToast();
  const save = useSaveMessageTemplate();
  const images = useEditorImages();
  const [formError, setFormError] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(templateSchema),
    defaultValues: template ? { name: template.name, subject: template.subject, body_html: template.body_html } : BLANK,
  });

  const onSubmit = (values) => {
    setFormError(null);
    save.mutate(
      { id: template?.id, ...values },
      {
        onSuccess: () => {
          toast.success('Template saved');
          navigate(TEMPLATES);
        },
        onError: (error) => {
          if (!applyServerErrors(error, setError, TEMPLATE_FIELDS)) setFormError(error);
        },
      },
    );
  };

  return (
    <Card className="xl:col-span-2">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <TextField label="Name" hint="Only your church’s team sees this." error={errors.name?.message} maxLength={NAME_MAX} registration={register('name')} />
        <TextField label="Subject" error={errors.subject?.message} maxLength={SUBJECT_MAX} registration={register('subject')} />
        <Controller
          name="body_html"
          control={control}
          render={({ field, fieldState }) => (
            <RichTextEditor
              label="Message"
              value={field.value}
              onChange={field.onChange}
              insertables={placeholdersFor(template?.kind)}
              images={images}
              error={fieldState.error?.message}
            />
          )}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => navigate(TEMPLATES)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Save template
          </Button>
        </div>
      </form>
    </Card>
  );
}

/** An existing template, found in the church's list (there's no one-template endpoint). */
function EditTemplate({ id }) {
  const navigate = useNavigate();
  const templates = useMessageTemplates();
  const [deleting, setDeleting] = useState(false);
  const template = templates.data?.find((item) => item.id === id);
  const header = (actions) => <PageHeader title="Edit template" icon={FileText} back={BACK} actions={actions} />;

  if (templates.isPending) {
    return (
      <>
        {header()}
        <div className={LAYOUT}>
          {/* The name (with its hint) and the subject. */}
          <EmailFormSkeleton fields={[{ hint: true }, {}]} className="xl:col-span-2" />
          <PlaceholderHelp placeholders={PLACEHOLDERS} />
        </div>
      </>
    );
  }
  if (couldNotLoad(templates)) {
    return (
      <>
        {header()}
        <ErrorState error={templates.error} onRetry={() => templates.refetch()} />
      </>
    );
  }
  if (!template) {
    return (
      <>
        {header()}
        <EmptyState
          icon={FileSearch}
          title="This template isn’t here"
          description="Someone may have deleted it."
          action={
            <Link to={TEMPLATES} variant="button">
              See the templates
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      {header(
        // The first-timer welcome is never deleted; it can be reset from the list (2E, ADR 0023).
        template.can_delete && (
          <Button variant="secondary" onClick={() => setDeleting(true)}>
            Delete template
          </Button>
        ),
      )}
      <div className={LAYOUT}>
        <TemplateForm template={template} />
        <PlaceholderHelp placeholders={placeholdersFor(template.kind)} />
      </div>
      <DeleteTemplateDialog template={template} isOpen={deleting} onOpenChange={setDeleting} onDeleted={() => navigate(TEMPLATES)} />
    </>
  );
}

/**
 * A message template (2C item 1), for admins and Follow-up leaders: a name the
 * team sees, and the subject and words a message starts from.
 */
export function TemplateEditorPage() {
  const { id } = useParams();
  if (id) return <EditTemplate key={id} id={id} />;

  return (
    <>
      <PageHeader title="New template" icon={FileText} back={BACK} description="Save a message you send often, to start from next time." />
      <div className={LAYOUT}>
        <TemplateForm />
        <PlaceholderHelp placeholders={PLACEHOLDERS} />
      </div>
    </>
  );
}
