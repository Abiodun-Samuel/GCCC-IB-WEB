import { HandHeart, MessageCircleQuestionMark, Sparkles } from 'lucide-react';

/**
 * The church's three forms (owner, 2026-12-11, item 7), in the old site's
 * order. `body` takes the church's short name.
 * @type {readonly { id: 'question' | 'prayer' | 'testimony', label: string, icon: import('react').ComponentType<{ className?: string }>, title: string, body: (churchName: string) => string, messageLabel: string, placeholder: string, submitLabel: string, noun: string, linkLabel: string }[]}
 */
export const FORM_KINDS = Object.freeze([
  {
    id: 'question',
    label: 'Question',
    icon: MessageCircleQuestionMark,
    title: 'Got a question?',
    body: () => 'Bible questions, life questions, doctrinal questions: ask them all. Our pastors read every one.',
    messageLabel: 'What would you like to ask?',
    placeholder: 'Type your questions here…',
    submitLabel: 'Send question',
    noun: 'question',
    linkLabel: 'Ask a question',
  },
  {
    id: 'prayer',
    label: 'Prayer request',
    icon: HandHeart,
    title: 'We’ll pray with you.',
    body: () => 'Send your prayer request knowing that whatever we ask in His name, He will do it. Let’s glorify the Father together.',
    messageLabel: 'What is your prayer request?',
    placeholder: 'Share your prayer request here…',
    submitLabel: 'Send prayer request',
    noun: 'prayer request',
    linkLabel: 'Send a prayer request',
  },
  {
    id: 'testimony',
    label: 'Testimony',
    icon: Sparkles,
    title: 'What has God done?',
    body: (churchName) =>
      `At ${churchName} we have a culture of sharing what the Lord has done. Your testimony strengthens the faith of the whole family.`,
    messageLabel: 'What is your testimony?',
    placeholder: 'Share what the Lord has done…',
    submitLabel: 'Send testimony',
    noun: 'testimony',
    linkLabel: 'Share a testimony',
  },
]);

const DEFAULT_KIND = 'question';

/** The form a `?tab=` asks for, or the question form for anything else. */
export const kindOf = (tab) => FORM_KINDS.find((kind) => kind.id === tab) ?? FORM_KINDS.find((kind) => kind.id === DEFAULT_KIND);

/** Where a form opens: the public forms page at its tab. */
export const formPath = (kind) => `/forms?tab=${kind}`;

/** The three ways in, for the homepage and the dashboards' quick links. */
export const FORM_LINKS = Object.freeze(
  FORM_KINDS.map((kind) => ({ kind: kind.id, label: kind.linkLabel, icon: kind.icon, to: formPath(kind.id) })),
);
