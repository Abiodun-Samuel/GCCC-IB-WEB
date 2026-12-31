import { useId } from 'react';
import { NewsletterSignUp } from '@/features/newsletter';

/**
 * The footer's second part (owner, 2026-12-30, ADR 0067): signing up for the
 * newsletter, beside its words on a wide screen. Its fields are as dark a
 * navy as the map's card, not the dashboard's grey (`--surface`).
 */
export function FooterNewsletter() {
  const titleId = useId();

  return (
    <section
      id="newsletter"
      aria-labelledby={titleId}
      className="relative isolate mt-14 grid scroll-mt-6 gap-7 overflow-hidden rounded-3xl border border-white/10 bg-[#0a1d2e] [--surface:#06182a] px-5 py-8 sm:mt-20 sm:px-8 sm:py-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-14 lg:px-10"
    >
      {/* A soft blue light from the corner, as on the hero. */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-24 -z-10 size-96 rounded-full bg-[#0998d5]/25 blur-3xl" />
      <div className="flex flex-col gap-2">
        <h2 id={titleId} className="text-2xl leading-tight font-bold tracking-tight text-white sm:text-3xl">
          Get Our <span className="text-[#38b6f0]">Newsletter</span>
        </h2>
        <p className="max-w-md text-base leading-relaxed text-white/75">
          News, events and encouragement from our church family. Unsubscribe whenever you like.
        </p>
      </div>
      <NewsletterSignUp />
    </section>
  );
}
