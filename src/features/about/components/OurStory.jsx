import { useId } from 'react';
import { PageBody } from '@/components/ui/PageHero/PageHero';
import { Skeleton, TextSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { LogoTile, PRACTICE, storyOf } from '@/features/homepage';
import { Photo } from '@/features/photos';

const LEAD = 'text-title leading-relaxed font-normal text-ink';
const REST = 'text-section leading-relaxed text-ink-muted';

/** The story's first paragraph while the church's details load: three lines, or four on a phone. */
const LEAD_LINES = ['w-full', 'w-11/12 sm:hidden', 'w-10/12', 'w-2/5'];

/** The first of About's photos, or the church's logo while it has none. */
function StoryPhoto({ home, photo, loading }) {
  return (
    <div data-story-photo="" className="aspect-4/3 overflow-hidden rounded-control">
      {loading && <Skeleton data-photo-skeleton="" className="size-full" />}
      {!loading && !photo && <LogoTile name={home.name} logoUrl={home.logoUrl} />}
      {photo && <Photo photo={photo} load="first" sizes="(min-width: 96rem) 45rem, (min-width: 64rem) 46vw, 100vw" className="size-full" />}
    </div>
  );
}

/**
 * Who the church is, in its own words (Church details), and what it does,
 * beside the first of About's photos.
 * @param {{ home: ReturnType<typeof import('@/features/homepage').homeChurch>, photo?: object, photosLoading: boolean }} props
 */
export function OurStory({ home, photo, photosLoading }) {
  const titleId = useId();
  const [lead, ...rest] = storyOf(home);
  // The default story already ends with it. It's the same whatever the church's details say, so it doesn't wait for them.
  const others = home.loading ? [] : rest.filter((paragraph) => paragraph !== PRACTICE);

  return (
    <section aria-labelledby={titleId}>
      <PageBody className="grid items-center gap-x-16 gap-y-10 py-14 lg:grid-cols-2 lg:py-20">
        <div className="flex max-w-xl flex-col gap-5">
          <h2 id={titleId} className="text-headline font-bold tracking-tight text-balance text-ink">
            Where Love, Family &amp; Kingdom converge.
          </h2>
          {home.loading ? <TextSkeleton data-story-skeleton="" widths={LEAD_LINES} bar="h-5" className={LEAD} /> : <p className={LEAD}>{lead}</p>}
          {[...others, PRACTICE].map((paragraph) => (
            <p key={paragraph} className={REST}>
              {paragraph}
            </p>
          ))}
        </div>
        {/* With no photo the church's logo stands in: not known until its details are here. */}
        <StoryPhoto home={home} photo={photo} loading={photosLoading || (home.loading && !photo)} />
      </PageBody>
    </section>
  );
}
