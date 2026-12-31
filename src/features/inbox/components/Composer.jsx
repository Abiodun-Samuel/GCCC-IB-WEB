import { zodResolver } from '@hookform/resolvers/zod';
import { SendHorizontal } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { TextAreaField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { useToast } from '@/components/ui/Toast/Toast';
import { applyServerErrors } from '@/lib/forms/forms';
import { useSendMessage } from '../api/useInbox';
import { messageSchema } from '../utils/messageSchema';

/** On a touch screen Enter starts a new line, as its keyboard shows; the button sends. */
const onTouch = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

/**
 * Where a message is written: Enter sends it (Shift+Enter starts a new
 * line), or the button does. The box empties as a message goes, ready for
 * the next one; if it can't be sent, its words come back before any written
 * since, or a toast says so once the writer has left the conversation.
 * @param {{ conversation: { id: string, name: string } }} props
 */
export function Composer({ conversation }) {
  const toast = useToast();
  const send = useSendMessage(conversation.id);
  const formRef = useRef(null);
  const [formError, setFormError] = useState(null);
  const form = useForm({ resolver: zodResolver(messageSchema), defaultValues: { body: '' } });

  const deliver = async (body) => {
    setFormError(null);
    try {
      await send.mutateAsync(body);
    } catch (error) {
      if (!formRef.current) {
        toast.error(`Your message to ${conversation.name} wasn’t sent. Open the conversation to send it again.`);
        return;
      }
      form.setValue('body', [body, form.getValues('body')].filter(Boolean).join('\n'));
      if (!applyServerErrors(error, form.setError, ['body'])) setFormError(error);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (send.isPending) return;
    let words = null;
    await form.handleSubmit(({ body }) => {
      words = body;
    })(event);
    if (words === null) return;
    // After handleSubmit, which marks the form submitted: a fresh box shows no error as the next message is started.
    form.reset();
    form.setFocus('body');
    deliver(words);
  };

  const onKeyDown = (event) => {
    // An Enter that finishes a word in an input method (IME) isn't a send.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || onTouch()) return;
    submit(event);
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="flex shrink-0 flex-col gap-2 border-t border-line px-4 py-3">
      <FormError error={formError} />
      <TextAreaField
        label="Message"
        rows={2}
        error={form.formState.errors.body?.message}
        registration={form.register('body')}
        onKeyDown={onKeyDown}
      />
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        <p className="flex-1 text-caption text-ink-muted pointer-coarse:hidden">
          Enter sends. Shift+Enter starts a new line.
        </p>
        <Button type="submit" loading={send.isPending}>
          <SendHorizontal className="size-4" aria-hidden="true" />
          Send
        </Button>
      </div>
    </form>
  );
}
