import { APP_NAME } from '@/lib/brand/appName';
import { addressLines } from '@/lib/format/address';

/**
 * What the homepage shows of the church (owner, 2026-12-11: every logo, name
 * and text from its saved details), from GET /church/profile. When they can't
 * load, the app's name and the GCCC mark stand in. While `loading`, show
 * placeholders for the logo and the texts, never the stand-ins: they'd change
 * in front of the visitor (owner, 2026-12-30).
 * @param {{ data?: object, isPending?: boolean }} profile the useChurchProfile query
 * @returns `name` everywhere; `shortName`, its short form, only for About's watermark
 */
export function homeChurch(profile) {
  const church = profile?.data ?? null;
  const lines = church ? addressLines(church) : [];
  return {
    church,
    loading: profile?.isPending ?? false,
    name: church?.name ?? APP_NAME,
    shortName: church?.short_name ?? APP_NAME,
    logoUrl: church?.logo_url ?? null,
    about: church?.about?.trim() || null,
    tagline: church?.tagline?.trim() || null,
    place: [church?.city, church?.state].filter(Boolean).join(', ') || lines.at(-1) || null,
  };
}

/** A text's paragraphs, split on blank lines. */
export const paragraphsOf = (text) =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
