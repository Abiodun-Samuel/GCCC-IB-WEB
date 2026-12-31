import { useEffect } from 'react';
import { useLocation, useOutletContext } from 'react-router';
import { usePageTitle } from '@/hooks/usePageTitle';
import { endTrip, finishTrip, goToSection } from '../utils/goToSection';
import AboutSection from '../components/about/AboutSection';
import FeaturedEvents from '../components/events/FeaturedEvents';
import GallerySection from '../components/gallery/GallerySection';
import HeroSection from '../components/hero/HeroSection';
import LatestSermons from '../components/sermons/LatestSermons';
import QuickActionsSection from '../components/quick-actions/QuickActionsSection';
import VerseBand from '../components/verse/VerseBand';

/**
 * GCCC Ibadan's homepage (phase H): the previous site's homepage, restored at
 * the owner's word, with the GCCC Hangout 2026 page's hero. Sections alternate
 * dark and light on purpose: the dark ones are the photographic ones, the light
 * ones the breathing room between them. The id #about is what the hero's "Who
 * We Are" scrolls to (the header's About is its own page, ADR 0068). The verse of the day (phase M) sits between
 * the hero and About, on their one canvas. The featured events (phase J) show
 * after About, only when there are some, and the sermons (phase K) after them.
 * The hero's, About's and the gallery's photos come from the dashboard (ADR
 * 0063); each keeps its room while they load, and there's no gallery without any.
 * Where the church is and the newsletter's sign-up are the footer's
 * (LandingFooter), and "Join Our Community" goes there.
 */
export function HomePage() {
  usePageTitle();
  // The frame (LandingLayout) reads the church's details once, for the header, this page and the footer.
  const { home, events, sermons, photos } = useOutletContext();
  const { hash } = useLocation();

  // Arriving at a section (/#about from the forms page): the keyboard carries on from there too.
  // Again once the events or sermons arrive, since their sections are drawn only then.
  const hasEvents = events.length > 0;
  const hasSermons = sermons.length > 0;
  const hasGallery = photos.loading || photos.gallery.length > 0;
  useEffect(() => {
    if (hash) goToSection(decodeURIComponent(hash.slice(1)));
    // A button's trip (the hero's, the header's): those sections move the one it goes to.
    else finishTrip();
  }, [hash, hasEvents, hasSermons, hasGallery]);
  useEffect(() => endTrip, []);

  return (
    <main id="main" className="w-full">
      <HeroSection
        church={home.church}
        name={home.name}
        logoUrl={home.logoUrl}
        loading={home.loading}
        photos={photos.hero}
        photosLoading={photos.loading}
      />
      <VerseBand />
      <AboutSection home={home} photos={photos.about} photosLoading={photos.loading} />
      {hasEvents && <FeaturedEvents events={events} />}
      {hasSermons && <LatestSermons sermons={sermons} />}
      {hasGallery && (
        <GallerySection photos={photos.gallery} total={photos.galleryTotal} loading={photos.loading} />
      )}
      <QuickActionsSection churchName={home.name} />
    </main>
  );
}
