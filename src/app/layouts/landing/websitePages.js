import { Calendar, FileText, House, Images, MapPin, MonitorPlay, Users } from 'lucide-react';
import { ABOUT_PATH } from '@/features/about';
import { CONTACT_PATH } from '@/features/contact';

/**
 * The website's pages, as its header and its footer both list them: each with
 * its name, its icon and where it is. `section` is a part of the homepage,
 * scrolled to there; `needs` is what must have something in it to show.
 */
const WEBSITE_PAGES = Object.freeze([
  { label: 'Home', icon: House, href: '/' },
  // Its own page (ADR 0068); the homepage's hero goes to the homepage's own part of it.
  { label: 'About', icon: Users, href: ABOUT_PATH },
  // Only while the homepage has featured events (phase J).
  { label: 'Events', icon: Calendar, href: '/#events', section: 'events', needs: 'events' },
  // Always, without waiting for the sermons (phase O, item 11): its page says so when there are none.
  { label: 'Sermons', icon: MonitorPlay, href: '/sermons' },
  // Only while the gallery has photos (ADR 0063).
  { label: 'Gallery', icon: Images, href: '/gallery', needs: 'gallery' },
  // How to reach the church, and its contact form (ADR 0066).
  { label: 'Contact', icon: MapPin, href: CONTACT_PATH },
  // The church's forms (phase I).
  { label: 'Forms', icon: FileText, href: '/forms' },
]);

/**
 * The pages with something to show now.
 * @param {{ events?: boolean, gallery?: boolean }} [has] whether there are featured events and gallery photos
 */
export const pagesToShow = (has = {}) => WEBSITE_PAGES.filter(({ needs }) => !needs || has[needs]);
