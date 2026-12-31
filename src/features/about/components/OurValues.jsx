import { useId } from 'react';
import { PageBody } from '@/components/ui/PageHero/PageHero';
import { VALUES } from '@/features/homepage';

/** What the church lives by, in the page's largest words, each with its meaning. */
export function OurValues() {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId} className="bg-accent-soft">
      <PageBody className="py-14 lg:py-20">
        <h2 id={titleId} className="text-title font-semibold text-ink">
          What we live by
        </h2>
        <dl className="mt-6">
          {VALUES.map(({ id, title, body }) => (
            <div key={id} className="grid gap-x-16 gap-y-2 border-t border-ink/15 py-6 sm:grid-cols-2 sm:items-center lg:py-8">
              <dt className="text-display font-extrabold tracking-[-0.03em] text-accent">{title}</dt>
              <dd className="max-w-md text-title font-normal text-ink">{body}</dd>
            </div>
          ))}
        </dl>
      </PageBody>
    </section>
  );
}
