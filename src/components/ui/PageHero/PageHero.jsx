import { cn } from '@/lib/cn';
import { BackLink } from '../BackLink/BackLink';
import { Skeleton } from '../Skeleton/Skeleton';
import { LogoWaves } from './LogoWaves';
import { PAGE_WIDTH } from './pageWidth';

/** Longer than this, a title takes the smaller size: a sermon's or an event's can run to several lines. */
const SHORT_TITLE = 32;

/**
 * The top of each of the website's inner pages (owner, 2026-12-30, ADR 0068):
 * the page's heading and a line under it on our navy, in both themes, with
 * room above and below, and the church's mark faint behind. Put it first in
 * the page's `<main>`, across its whole width, then the page's own words in a
 * PageBody.
 * @param {{
 *   title?: string,
 *   intro?: React.ReactNode,
 *   back?: { to: string, label: string },
 *   loading?: boolean,
 *   children?: React.ReactNode,
 * }} props `back`: the list this page is one of; `loading`: the title isn't known yet, so a block stands in;
 *   `children`: what else belongs with the title, such as a sermon's day and length
 */
export function PageHero({ title, intro, back, loading = false, children }) {
  return (
    <header className="relative isolate overflow-hidden bg-navy text-on-feature">
      {/* A band under the words on phones and tablets; from 1024px, beside them on the right, the hero's whole height. */}
      <LogoWaves className="absolute right-0 bottom-0 -z-10 h-28 w-full lg:h-full lg:w-2/5 xl:w-1/2" />
      <div data-page-body="" className={cn(PAGE_WIDTH, 'pt-16 pb-32 md:pt-20 md:pb-36 lg:py-28')}>
        <div className="flex max-w-3xl flex-col items-start gap-5">
          {back && <BackLink tone="feature" {...back} />}
          {loading ? (
            <Skeleton data-hero-title-skeleton="" className="h-[1lh] w-4/5 bg-on-feature/10 text-display" />
          ) : (
            <h1
              className={cn(
                'max-w-full font-extrabold tracking-[-0.03em] text-balance wrap-break-word',
                title.length > SHORT_TITLE ? 'text-headline' : 'text-display',
              )}
            >
              {title}
            </h1>
          )}
          {intro && <p className="w-full max-w-xl text-title font-normal text-on-feature-muted">{intro}</p>}
          {children}
        </div>
      </div>
    </header>
  );
}

/**
 * The rest of a page of the website, under its PageHero and in line with it.
 * @param {{ className?: string, children: React.ReactNode }} props
 */
export function PageBody({ className, children }) {
  return (
    <div data-page-body="" className={cn(PAGE_WIDTH, 'pt-10 pb-20 lg:pt-14', className)}>
      {children}
    </div>
  );
}
