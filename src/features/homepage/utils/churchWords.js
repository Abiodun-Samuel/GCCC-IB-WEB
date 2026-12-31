import { Crown, Heart, Users } from 'lucide-react';
import { paragraphsOf } from './church';

// The church's own words on the website, wherever they're said: the homepage,
// the About page (ADR 0068) and the footer. Its name and its "about" come from
// Church details; the rest are the old site's.

/** The line it welcomes people with. */
export const WELCOME = 'A vibrant family rooted and growing in the Grace and Knowledge of God.';

/** What it does, and why. */
export const PRACTICE =
  'We do the Word, yield to the Spirit and practice the Culture of God’s Kingdom, with a deep desire to regularly experience and manifest the Glory of God.';

/** Where it's going. */
export const PLAN = 'The plan is to take our generation for Jesus.';

/** What it lives by. */
export const VALUES = Object.freeze([
  { id: 'love', icon: Heart, title: 'Love', body: 'Extending the love of Christ to every person, no conditions.' },
  { id: 'family', icon: Users, title: 'Family', body: 'Close-knit believers carrying one another through every season.' },
  { id: 'kingdom', icon: Crown, title: 'Kingdom', body: 'Kingdom culture practiced in every space we occupy.' },
]);

/** Who it is, for a church with no "about" in its details yet. */
export const introductionOf = (name) =>
  `${name} is a growing community of close-knit believers, extending the frontiers of the Kingdom on all sides.`;

/**
 * Its story, a paragraph each: its own "about", else its introduction and what it does.
 * @param {{ name: string, about?: string | null }} church
 */
export const storyOf = ({ name, about }) => (about ? paragraphsOf(about) : [introductionOf(name), PRACTICE]);
