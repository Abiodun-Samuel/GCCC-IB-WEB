// The old homepage's shared values (phase H, restored at the owner's word).
import { formPath } from '@/features/forms';

export const SECTION_SPACING = 'py-20 sm:py-28 lg:py-36';

/** The quick actions open the church's own forms (phase I), each at its tab. */
export const QUICK_ACTION_LINKS = [
  { to: formPath('question'), src: '/images/forms/question2.png', alt: 'question' },
  { to: formPath('prayer'), src: '/images/forms/prayer2.png', alt: 'prayer' },
  { to: formPath('testimony'), src: '/images/forms/testimony2.png', alt: 'testimony' },
];
