import { useId } from 'react';
import { useOutletContext } from 'react-router';
import { TOUCH_HEIGHT } from '@/components/ui/controlSize';
import { PageBody, PageHero } from '@/components/ui/PageHero/PageHero';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { usePageTitle } from '@/hooks/usePageTitle';
import { churchContacts } from '@/lib/format/contacts';
import { formatDay } from '@/lib/format/format';

/** When these words last changed. Change it with them. */
const UPDATED = '2026-12-29';

/** A titled part of the page: its heading, which stays in view beside its words on a wide screen, and names it for screen readers. */
function Part({ title, children }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid gap-x-12 gap-y-3 border-t border-line pt-8 first:border-t-0 first:pt-0 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <h2 id={id} className="self-start text-title font-semibold text-ink lg:sticky lg:top-28">
        {title}
      </h2>
      <div className="flex max-w-4xl flex-col gap-4 text-section text-ink-muted">{children}</div>
    </section>
  );
}

/** Each item's name, then what there is to say about it. */
function Items({ items }) {
  return (
    <dl className="flex flex-col gap-4">
      {items.map(([name, words]) => (
        <div key={name} className="grid gap-x-6 gap-y-0.5 sm:grid-cols-[13rem_minmax(0,1fr)]">
          <dt className="font-medium text-ink">{name}</dt>
          <dd>{words}</dd>
        </div>
      ))}
    </dl>
  );
}

const KEPT = [
  ['First timers', 'What you tell us on the first-timer form, such as your name, phone number, email and birthday. Then your visits, and the calls and messages between us.'],
  ['Members', 'Your contact details, when you became a member, the units you serve in, and any follow-up.'],
  ['Website forms', 'Your name, phone number and what you write, when you send a question, a prayer request or a testimony. When you send us a message: your name, email address, phone number if you give one, and what you write.'],
  ['Events', 'Your name, phone number, email if you give one, and your answers, when you register.'],
  ['If we email you from a list', 'Your email address, and your first name if we have it, for 90 days after the email goes. You aren’t added to our records.'],
  ['Our newsletter', 'Your first name and email address, once you ask for it, until you unsubscribe. If you’re part of the church we may send you one too, at the email you gave us. Once you unsubscribe we keep your address only so that nobody sends you another, and delete it if you ask. Signing up doesn’t add you to our other records.'],
  ['A photo of you', 'Only if you agree to one being taken, to help us put a face to your name. Whoever can see your details sees it, and it’s deleted with your record or whenever you ask.'],
  ['If you sign in', 'Your email, your photo if you add one, and your password in a scrambled form nobody can read. Also when you signed in, and the internet address and browser you used.'],
];

const SEEN_BY = [
  ['Our admins', 'Everyone’s details and follow-up, the website’s forms, and who registered for an event. Never your password, or private messages they’re not part of.'],
  ['Follow-up leaders', 'First timers’ and members’ details and follow-up.'],
  ['Our follow-up team', 'First timers’ details, visits and follow-up, and what they told us on the first-timer form.'],
  ['Whoever follows you up', 'Your details, your visits, and what you told us on the first-timer form.'],
  ['Your unit’s leaders', 'The names and contact details of those in their unit.'],
  ['Whoever reads the website’s forms', 'The prayer requests, questions, testimonies or messages sent to us. Our admins choose who, and nobody else sees them. A message from our contact form also goes to the church’s email inbox.'],
  ['People who serve', 'Each other’s names and birthdays.'],
];

const COMPANIES = [
  ['ZeptoMail', 'Delivers our emails, so it handles your email address and what the email says. It tells us if one of our emails to you bounced or was marked as spam and, if we turn it on, when a message from us was opened or a link in it clicked (never a sign-in code or password email). We never keep where you were, your device or your internet address from that.'],
  ['Hostinger', 'Runs our website and our newsletter’s mailbox, so it handles what we keep and the newsletters we send you. We don’t track whether you open one or click a link in it. We may check its mailbox for newsletters that came back, so we stop writing to addresses that don’t work.'],
  ['Cloudinary', 'Stores the pictures in our events and emails.'],
  ['YouTube', 'Holds our sermons. Their pictures load with the page, and YouTube’s player only when you press Play.'],
  ['Google Maps', 'Shows where we are, on our website’s pages.'],
  ['Google sign-in', 'Tells us your email address, only if you choose to sign in with Google.'],
  ['Have I Been Pwned', 'Checks that a password you choose isn’t on a list of leaked ones. Your password is never sent to it.'],
];

const ASK_FOR = [
  ['See it', 'Ask, and an admin can give you a copy of what we keep about you.'],
  ['Correct it', 'Change it on your profile if you sign in, or tell us what’s wrong.'],
  ['Stop our emails', 'Use “Stop these emails” at the foot of a message from us, and turn them on again in My profile whenever you like. Our newsletter has its own “Unsubscribe” link. We’ll still email you about your own account and when you register for an event.'],
  ['Stop being contacted', 'Tell whoever is in touch with you, or any admin.'],
  ['Have it deleted', 'Ask, and an admin deletes it. It can’t be undone. All that stays is a note, without your name, that a record was deleted.'],
];

/**
 * What the church keeps about people, who sees it, and what they can ask
 * for (phase P), for anyone, in the homepage's frame. Every sentence is
 * about what this app does: change them together.
 */
export function PrivacyPage() {
  usePageTitle('Privacy');
  const { home } = useOutletContext();
  const contacts = home.church ? churchContacts(home.church) : [];

  return (
    <main id="main">
      <PageHero
        title="How we look after your details"
        intro={`This page says what ${home.name} keeps about you, who can see it, and how to have it changed or removed.`}
      />
      <PageBody>
        <div className="flex flex-col gap-10">
          <Part title="What we keep">
            <Items items={KEPT} />
            <p>At our services we count how many people came, not who. Only first timers’ visits are kept by name, so we know how to welcome them.</p>
          </Part>
          <Part title="What we use it for">
            <p>
              To welcome you and keep in touch by phone, WhatsApp, text and email, answer what you send us, greet you on your birthday, and tell you about the events you register for. If you sign in, also to keep your account safe.
            </p>
            <p>There’s no advertising here, and nothing that follows what you do on other websites.</p>
          </Part>
          <Part title="Who can see it">
            <Items items={SEEN_BY} />
            <p>Only our admins see who registered for an event.</p>
          </Part>
          <Part title="Other companies involved">
            <Items items={COMPANIES} />
          </Part>
          <Part title="How it’s kept safe">
            <p>Phone numbers, home addresses, birthdays, what you send us from the website and private messages are encrypted where they’re stored.</p>
            <p>Admins and our follow-up team enter a code sent to their email each time they sign in with a password. We keep a record of sign-ins, changes to accounts and settings, downloads and deletions, which only super admins read.</p>
          </Part>
          <Part title="On your device">
            <p>
              If you sign in, your browser remembers it until you sign out or it runs out. It also remembers whether you chose the light or dark look. Signing in with Google sets one cookie for a few minutes. YouTube and Google Maps may keep their own.
            </p>
          </Part>
          <Part title="What you can ask for">
            <Items items={ASK_FOR} />
            <p>We keep your details until you ask us to delete them, or we no longer need them.</p>
          </Part>
          <Part title="How to reach us">
            {home.loading ? (
              <Skeleton className="h-5 w-64 max-w-full" />
            ) : contacts.length > 0 ? (
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {contacts.map((contact) => (
                  <li key={contact.kind}>
                    <a
                      href={contact.href}
                      className={`inline-flex min-h-6 items-center font-medium wrap-anywhere text-accent underline underline-offset-4 hover:text-ink ${TOUCH_HEIGHT}`}
                    >
                      {contact.text}
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Ask one of our admins or leaders.</p>
            )}
            <p>If you’re not happy with how we’ve handled your details, you can also complain to the Nigeria Data Protection Commission.</p>
          </Part>
        </div>
        <p className="mt-10 text-caption text-ink-muted">{`Last changed ${formatDay(UPDATED)}.`}</p>
      </PageBody>
    </main>
  );
}
