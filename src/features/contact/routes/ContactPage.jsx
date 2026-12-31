import { useId } from 'react';
import { useOutletContext } from 'react-router';
import { PageBody, PageHero } from '@/components/ui/PageHero/PageHero';
import { usePageTitle } from '@/hooks/usePageTitle';
import { ContactDetails } from '../components/ContactDetails';
import { ContactForm } from '../components/ContactForm';

/**
 * The church's contact page (owner, 2026-12-30, ADR 0066), for anyone, in the
 * website's frame: the one place its contact form is, beside how else to
 * reach it. Where it is, with the map, is in the footer right below.
 */
export function ContactPage() {
  usePageTitle('Contact');
  const { home } = useOutletContext();
  const formTitleId = useId();

  return (
    <main id="main">
      <PageHero
        title="Contact us"
        intro={`A question, a visit you’re planning or just to say hello: ${home.name} would love to hear from you.`}
      />
      <PageBody className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:gap-8 xl:grid-cols-[24rem_1fr]">
        <ContactDetails home={home} />
        <section aria-labelledby={formTitleId} className="flex min-w-0 flex-col gap-6 rounded-control border border-line bg-surface p-5 shadow-sm sm:p-8">
          <div className="flex flex-col gap-2">
            <h2 id={formTitleId} className="text-title font-semibold text-ink">
              Send us a message
            </h2>
            <p className="text-section text-ink-muted">We read every message, and we’ll reply by email.</p>
          </div>
          <ContactForm countryCode={home.church?.country_code ?? null} />
        </section>
      </PageBody>
    </main>
  );
}
