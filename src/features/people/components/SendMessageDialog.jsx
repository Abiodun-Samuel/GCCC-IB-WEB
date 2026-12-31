import { useState } from 'react';
import { useSession } from '@/app/session';
import { Alert } from '@/components/ui/Alert/Alert';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { FormField } from '@/components/ui/FormField/FormField';
import { Modal } from '@/components/ui/Modal/Modal';
import { RadioGroup } from '@/components/ui/RadioGroup/RadioGroup';
import { Textarea } from '@/components/ui/Textarea/Textarea';
import { useToast } from '@/components/ui/Toast/Toast';
import { CHANNELS, TemplatePicker, WORDS_MAX, fillText } from '@/features/messages';
import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { firstNameOf } from '@/lib/format/format';
import { whatsAppUrl } from '@/lib/format/phoneLinks';
import { useSendByHand } from '../api/usePeople';

const BIRTHDAY_TEMPLATE = 'birthday_greeting';
const BUTTONS = 'flex flex-col-reverse gap-3 sm:flex-row sm:justify-end';

/**
 * The ways someone can be sent a message, in order: WhatsApp (their
 * WhatsApp number, else their phone), and email when they can get one.
 * @param {{ phone: string | null, whatsapp: string | null }} person
 * @param {boolean} emailable
 * @returns {('whatsapp' | 'email')[]}
 */
export const messageChannels = (person, emailable) => [
  ...((person.whatsapp ?? person.phone) ? ['whatsapp'] : []),
  ...(emailable ? ['email'] : []),
];

/** What a server refusal says: the field's reason for a 422, else its message. */
const refusal = (error) =>
  isApiError(error) && error.status === 422 ? (Object.values(error.fieldErrors).flat()[0] ?? error.message) : errorMessage(error);

/**
 * Messaging one person from their page (round C2, spec 18.8). By WhatsApp:
 * start from a template (their name filled in) or write, open WhatsApp with
 * the words in, then "Did you send it?" records it on
 * their timeline; nothing is kept before that. By email, `onEmail` opens
 * the composer. A birthday message starts from the birthday greeting.
 * Mount it only while it's open.
 * @param {{ person: { id: string, name: string, first_name: string, phone: string | null, whatsapp: string | null }, channels: string[], purpose?: 'birthday' | null, onEmail: () => void, onClose: () => void }} props
 */
export function SendMessageDialog({ person, channels, purpose = null, onEmail, onClose }) {
  const { me } = useSession();
  const toast = useToast();
  const send = useSendByHand(person.id);
  const [channel, setChannel] = useState(channels[0]);
  const [template, setTemplate] = useState(null);
  const [words, setWords] = useState('');
  const [problem, setProblem] = useState('');
  const [asking, setAsking] = useState(false);
  const values = { first_name: person.first_name, church_name: me.church.name, sender_first_name: firstNameOf(me.account) };

  const pick = (picked) => {
    setTemplate(picked);
    setWords(fillText(picked.text, values));
  };

  const byHand = channel === 'whatsapp';
  const trimmed = words.trim();
  const title = purpose === 'birthday' ? `Send ${person.first_name} a birthday message` : `Message ${person.first_name}`;

  const open = (event) => {
    if (trimmed === '') {
      event.preventDefault();
      setProblem('Write the message.');
      return;
    }
    setProblem('');
    setAsking(true);
  };

  const record = () =>
    send.mutate(
      {
        channel,
        words: trimmed,
        purpose: purpose ?? (template?.kind === BIRTHDAY_TEMPLATE ? 'birthday' : null),
      },
      {
        onSuccess: () => {
          toast.success(`Recorded on ${person.first_name}’s timeline`);
          onClose();
        },
      },
    );

  return (
    <Modal title={asking ? 'Did you send it?' : title} isOpen onOpenChange={(isOpen) => !isOpen && onClose()}>
      {asking ? (
        <div className="flex flex-col gap-5">
          {send.error && (
            <Alert variant="error">
              <p>{refusal(send.error)}</p>
            </Alert>
          )}
          <p className="text-ui text-ink">
            {`Say yes once your WhatsApp message to ${person.first_name} has gone. It goes on their timeline.`}
          </p>
          <div className={BUTTONS}>
            <Button variant="secondary" onClick={() => setAsking(false)} disabled={send.isPending}>
              Not yet
            </Button>
            <Button onClick={record} loading={send.isPending}>
              Yes, I sent it
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {channels.length > 1 && (
            <RadioGroup
              label="Send by"
              orientation="horizontal"
              options={channels.map((value) => ({ value, label: CHANNELS[value].label }))}
              value={channel}
              onChange={setChannel}
            />
          )}
          {byHand ? (
            <>
              {/* A birthday message starts from the birthday greeting. */}
              <TemplatePicker startKind={purpose === 'birthday' ? BIRTHDAY_TEMPLATE : null} onPick={pick} />
              <FormField
                label="Message"
                hint="WhatsApp opens with these words. You send it from your phone, then say so here."
                error={problem}
              >
                {(field) => (
                  <Textarea
                    id={field.inputId}
                    aria-describedby={field.describedBy}
                    invalid={field.invalid}
                    rows={8}
                    maxLength={WORDS_MAX}
                    value={words}
                    onChange={(event) => setWords(event.target.value)}
                  />
                )}
              </FormField>
              <div className={BUTTONS}>
                <Button variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
                <a
                  href={whatsAppUrl(person.whatsapp ?? person.phone, trimmed)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses('primary', 'md')}
                  onClick={open}
                >
                  Open WhatsApp
                </a>
              </div>
            </>
          ) : (
            <>
              <p className="text-ui text-ink-muted">You’ll write the email next, and can send it now or later.</p>
              <div className={BUTTONS}>
                <Button variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
                <Button onClick={onEmail}>Write the email</Button>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
