import { memo } from 'react';
import SectionHeader from '@/features/homepage/components/shared/SectionHeader';
import ImagePanel from './ImagePanel';
import TextPanel from './TextPanel';
import ValuesGrid from './ValuesGrid';

/**
 * Retained by design: this section keeps the layout it already had. Only the
 * photographs (the dashboard's, ADR 0063) and the shared section header changed.
 * @param {{ home: ReturnType<typeof import('../../utils/church').homeChurch>, photos: object[], photosLoading: boolean }} props
 */
const AboutSection = ({ home, photos, photosLoading }) => (
  <section
    id="about"
    aria-labelledby="about-title"
    // The page pads for the fixed header (theme.css): 64px on phones, so 16px more here.
    // The hero's own colour in both modes, so the two read as one canvas (owner, 2026-12-11: "blend
    // smoothly without any distinction"). Nothing is drawn across the join (a glow clipped at the
    // top edge would draw the very line it's meant to hide), and the gap above is the hero's own.
    className="relative w-full scroll-mt-4 overflow-hidden bg-white pt-4 pb-20 sm:scroll-mt-0 sm:pt-8 sm:pb-28 lg:pt-10 lg:pb-36 dark:bg-[#0a1d2e]"
  >
    <div className="container relative z-10 mx-auto overflow-clip px-2">
      <SectionHeader
        tone="light"
        eyebrow="Who We Are"
        titleId="about-title"
        titleLead="A Family"
        titleAccent="on Mission"
        subtitle="More than a gathering, a family of believers committed to the Word, the Spirit, and one another."
      />

      <div className="mb-14 grid grid-cols-1 items-center gap-10 sm:mb-16 lg:grid-cols-2 lg:gap-20">
        <ImagePanel
          name={home.name}
          place={home.place}
          logoUrl={home.logoUrl}
          photos={photos}
          // With none, the church's logo stands in: not known until its details are here.
          loading={photosLoading || (home.loading && photos.length === 0)}
        />
        <TextPanel name={home.name} shortName={home.shortName} about={home.about} loading={home.loading} />
      </div>

      <ValuesGrid />
    </div>
  </section>
);

export default memo(AboutSection);
