import { Eye, PenLine, Trash2, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { RowActions } from '@/components/ui/RowActions/RowActions';
import { useToast } from '@/components/ui/Toast/Toast';
import { errorMessage } from '@/lib/api/errorMessage';
import { firstNameOf } from '@/lib/format/format';
import { useDeleteBirthdayMessage } from '../api/useBirthdays';
import { birthdayEmailPath, personalOf, personalWouldGo } from '../utils/birthdays';

/**
 * Taking back a personal email that hasn't gone: while it waits, the general
 * greeting goes instead; once its day has passed, it's only deleted.
 */
const takingBack = (state, firstName, greetingOn) =>
  state === 'waiting'
    ? {
        action: 'Use the general email',
        icon: Undo2,
        title: `Use the general email for ${firstName}?`,
        message: greetingOn
          ? 'Their personal email is deleted, and the general birthday greeting goes instead.'
          : 'Their personal email is deleted. The general greeting is off, so no birthday email goes.',
        done: greetingOn ? `${firstName} gets the general email.` : `${firstName}’s personal email deleted.`,
      }
    : {
        action: 'Delete the personal email',
        icon: Trash2,
        title: `Delete ${firstName}’s personal email?`,
        message: 'It wasn’t sent, and what was written is lost.',
        done: `${firstName}’s personal email deleted.`,
      };

/**
 * A birthday's actions: read its personal email, write one when it would
 * go, change one that hasn't gone, or, after a check, take it back.
 * Nothing for someone with none whom no email can reach.
 * @param {{ row: { person: { id: string, name: string }, why: string | null, personal: { state: 'waiting' | 'sent' | 'not_sent' } | null, next_personal: { state: 'waiting' } | null }, from: string, greetingOn: boolean, onView: () => void }} props
 *   `from` is the list's address, where the email's page leads back to
 */
export function BirthdayRowActions({ row, from, greetingOn, onView }) {
  const navigate = useNavigate();
  const toast = useToast();
  const remove = useDeleteBirthdayMessage();
  const [asking, setAsking] = useState(false);
  const { person } = row;
  const firstName = firstNameOf(person);
  const state = personalOf(row)?.state;
  const unsent = state === 'waiting' || state === 'not_sent';
  const back = takingBack(state, firstName, greetingOn);

  const items = [
    state && { id: 'view', label: 'View the personal email', icon: Eye, onAction: onView },
    (unsent || personalWouldGo(row)) && {
      id: 'write',
      label: unsent ? 'Change the personal email' : 'Write a personal email',
      icon: PenLine,
      onAction: () => navigate(birthdayEmailPath(person), { state: { from } }),
    },
    unsent && { id: 'back', label: back.action, icon: back.icon, onAction: () => setAsking(true) },
  ].filter(Boolean);

  const takeBack = async () => {
    try {
      await remove.mutateAsync(person.id);
    } catch (error) {
      toast.error(errorMessage(error));
      throw error; // keeps the check open
    }
    toast.success(back.done);
  };

  return (
    <>
      <RowActions label={`Actions for ${person.name}`} items={items} />
      <ConfirmDialog
        title={back.title}
        message={back.message}
        confirmLabel={back.action}
        isOpen={asking}
        onOpenChange={setAsking}
        onConfirm={takeBack}
      />
    </>
  );
}
