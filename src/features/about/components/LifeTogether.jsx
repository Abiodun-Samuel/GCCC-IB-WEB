import { useId } from 'react';
import { Link } from '@/components/ui/Link/Link';
import { PageBody } from '@/components/ui/PageHero/PageHero';
import { cn } from '@/lib/cn';
import { Photo } from '@/features/photos';

/**
 * Three of About's photos in a row: the first over the other two on phones.
 * @param {{ photos: object[], galleryLink: boolean }} props `photos`: exactly three; `galleryLink`: the gallery has photos to see
 */
export function LifeTogether({ photos, galleryLink }) {
  const titleId = useId();

  return (
    <section aria-labelledby={titleId}>
      <PageBody className="pt-14 pb-0 lg:pt-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id={titleId} className="text-headline font-bold tracking-tight text-ink">
            Life together
          </h2>
          {galleryLink && (
            <Link variant="button" buttonVariant="secondary" to="/gallery">
              See the gallery
            </Link>
          )}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
          {photos.map((photo, index) => (
            <Photo
              key={photo.id}
              photo={photo}
              sizes="(min-width: 96rem) 30rem, (min-width: 40rem) 33vw, 100vw"
              className={cn('aspect-4/5 w-full rounded-control', index === 0 && 'max-sm:col-span-2 max-sm:aspect-4/3')}
            />
          ))}
        </div>
      </PageBody>
    </section>
  );
}
