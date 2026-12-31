import { Eye } from 'lucide-react';
import { Panel } from '@/components/ui/Panel/Panel';
import { RichTextEditor } from '@/components/ui/RichTextEditor/RichTextEditor';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { fillHtml, fillText } from '../utils/placeholders';

/**
 * The message as one person will get it, with the placeholders filled for
 * them the way the server fills them (escaped). Shown read-only, through the
 * editor, so nothing in it can run. A Panel by its round icon (design A).
 * @param {{ firstName: string, values: { first_name: string, church_name: string, sender_first_name: string }, subject: string, bodyHtml: string, note?: string, className?: string }} props
 *   `note` says, under the words, how they differ for some people (an email to a group's sign-in paragraph)
 */
export function MessagePreview({ firstName, values, subject, bodyHtml, note, className }) {
  return (
    <Panel icon={Eye} title={`Preview for ${firstName}`} className={className}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1 border-b border-line pb-3">
          <span className="text-caption text-ink-muted">Subject</span>
          <p className="text-ui font-semibold wrap-break-word text-ink">
            {subject.trim() ? (
              fillText(subject, values)
            ) : (
              <span className="font-normal text-ink-subtle">No subject yet</span>
            )}
          </p>
        </div>
        <RichTextEditor
          label={`The message ${firstName} will get`}
          value={fillHtml(bodyHtml, values)}
          readOnly
        />
        {note && <p className="text-caption text-ink-muted">{note}</p>}
        <p className="text-caption text-ink-muted">
          Every email ends with your church’s details and a link to stop these emails.
        </p>
      </div>
    </Panel>
  );
}

/**
 * The preview's place while its page loads: the Panel by its round icon, a
 * bar for its heading (the first name isn't known yet), the subject's two
 * lines and the words.
 * @param {{ className?: string }} props
 */
export function MessagePreviewSkeleton({ className }) {
  return (
    <div aria-hidden="true" data-preview-skeleton="" className={className}>
      <Panel icon={Eye} title={<Skeleton as="span" className="inline-block h-3.5 w-32 align-middle" />}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 border-b border-line pb-3">
            <Skeleton className="h-3 w-14" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-3 w-full" />
        </div>
      </Panel>
    </div>
  );
}
