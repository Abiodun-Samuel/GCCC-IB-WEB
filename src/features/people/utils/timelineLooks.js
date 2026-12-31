import {
  BadgeCheck,
  Ban,
  BellRing,
  Cake,
  Camera,
  CameraOff,
  CalendarClock,
  CalendarPlus,
  CalendarX,
  Church,
  PhoneCall,
  CircleDot,
  HandHeart,
  Mail,
  MailCheck,
  MailWarning,
  MailX,
  MessageCircle,
  MessageSquareText,
  Pencil,
  RotateCcw,
  UserPlus,
  UserRoundCog,
  UserRoundX,
} from 'lucide-react';

/**
 * Each kind of timeline entry's icon and tone (2C item 13), so the history
 * reads at a glance. Words always say what happened; the icon only helps.
 * @type {Readonly<Record<string, { icon: import('react').ComponentType<{ className?: string }>, tone: 'primary' | 'success' | 'warning' | 'danger' | 'neutral' }>>}
 */
export const TIMELINE_LOOKS = Object.freeze({
  created: { icon: UserPlus, tone: 'primary' },
  assigned: { icon: UserRoundCog, tone: 'neutral' },
  details_updated: { icon: Pencil, tone: 'neutral' },
  visited_again: { icon: Church, tone: 'success' },
  // Phase D: at a service that counts as a visit.
  visited: { icon: Church, tone: 'success' },
  // Phase C: follow-up stopped with a stop status, and resumed.
  stopped: { icon: Ban, tone: 'warning' },
  resumed: { icon: RotateCcw, tone: 'success' },
  // Phase C: made a member, and their follow-up ending 8 weeks later.
  integrated: { icon: BadgeCheck, tone: 'success' },
  follow_up_ended: { icon: UserRoundX, tone: 'neutral' },
  feedback: { icon: MessageSquareText, tone: 'primary' },
  // 2C item 1: the note is the subject they got.
  email_sent: { icon: Mail, tone: 'primary' },
  emails_stopped: { icon: MailX, tone: 'warning' },
  // Phase Q: they turned the church's emails on again from their profile.
  emails_resumed: { icon: MailCheck, tone: 'success' },
  // 2E: the welcome, sent by email or WhatsApp; or the email failed.
  welcome_sent: { icon: HandHeart, tone: 'success' },
  welcome_failed: { icon: MailWarning, tone: 'warning' },
  // 2F: the church's birthday greeting went by email.
  birthday_greeting_sent: { icon: Cake, tone: 'success' },
  // Round C2: a message sent by WhatsApp from the member's phone.
  message_sent: { icon: MessageCircle, tone: 'primary' },
  // 3A: a recorded contact (call, WhatsApp, visit or met at church).
  contact: { icon: PhoneCall, tone: 'primary' },
  // 3A: a call or visit booked, moved or cancelled.
  booked: { icon: CalendarPlus, tone: 'primary' },
  booking_moved: { icon: CalendarClock, tone: 'neutral' },
  booking_cancelled: { icon: CalendarX, tone: 'warning' },
  // Phase R: the church's photo of them, added, changed or removed.
  photo_added: { icon: Camera, tone: 'primary' },
  reminder_sent: { icon: BellRing, tone: 'primary' },
  photo_changed: { icon: Camera, tone: 'neutral' },
  photo_removed: { icon: CameraOff, tone: 'neutral' },
});

/** A kind the app doesn't know yet still gets a look. */
export const lookOf = (kind) => TIMELINE_LOOKS[kind] ?? { icon: CircleDot, tone: 'neutral' };
