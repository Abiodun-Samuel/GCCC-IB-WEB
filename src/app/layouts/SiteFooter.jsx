import { BrandMark } from '@/components/ui/BrandMark/BrandMark';
import { Container } from '@/components/ui/Container/Container';

/**
 * The footer of the dashboard and of the other pages (phase O, owner:
 * "dashboard footer should display only logo and copyright"; phase Q: joining,
 * the first-timer form, signing in and so on have the same one): the church's
 * logo and the copyright in its name. The website has its own (LandingFooter).
 * @param {{ name: string, logoUrl?: string | null, loading?: boolean }} props `loading` while the church's details are on their way
 */
export function SiteFooter({ name, logoUrl, loading }) {
  return (
    <footer className="border-t border-line py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {/* The same column as the page above, so the two line up. */}
      <Container className="flex flex-col items-center gap-3 text-center">
        <BrandMark name={name} logoUrl={logoUrl} loading={loading} size="sm" className="opacity-80" />
        <p className="text-caption text-ink-muted">
          © {new Date().getFullYear()} {name}. All rights reserved.
        </p>
      </Container>
    </footer>
  );
}
