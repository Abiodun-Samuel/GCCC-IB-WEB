import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { TextAreaField } from '@/components/ui/FormControls/TextFields';
import { FormError } from '@/components/ui/FormError/FormError';
import { Modal } from '@/components/ui/Modal/Modal';
import { applyServerErrors } from '@/lib/forms/forms';
import { useChangeMessage } from '../api/useInbox';
import { messageSchema } from '../utils/messageSchema';

/**
 * Changes one of your own messages (phase M), for 15 minutes after it was
 * sent. Mount it only while it's open.
 * @param {{ conversationId: string, message: { id: string, body: string }, onClose: () => void }} props
 */
export function EditMessageDialog({ conversationId, message, onClose }) {
  const change = useChangeMessage(conversationId);
  const [formError, setFormError] = useState(null);
  const form = useForm({ resolver: zodResolver(messageSchema), defaultValues: { body: message.body } });

  const onSubmit = ({ body }) => {
    setFormError(null);
    change.mutate(
      { messageId: message.id, body },
      {
        onSuccess: onClose,
        onError: (error) => {
          if (!applyServerErrors(error, form.setError, ['body'])) setFormError(error);
        },
      },
    );
  };

  return (
    <Modal title="Edit your message" isOpen onOpenChange={(isOpen) => !isOpen && onClose()}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <FormError error={formError} />
        <TextAreaField
          label="Message"
          rows={4}
          hint="You can change a message for 15 minutes after sending it. The others see that it was edited."
          error={form.formState.errors.body?.message}
          registration={form.register('body')}
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={change.isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={change.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
