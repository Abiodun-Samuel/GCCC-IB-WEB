/**
 * The round brand icons in a SettingsSection's title row (design A): its
 * first child, the icon beside the heading. Icons in its content don't count.
 * @param {HTMLElement} region the section, found by its name
 */
export const titleIconsOf = (region) =>
  region.firstElementChild.querySelectorAll('.rounded-full.bg-primary-100');

/**
 * The column a PageBanner's block (back link and panel) sits in: the page's
 * own, which spaces the banner and each part under it (design A).
 * @param {HTMLElement} banner the banner's region
 */
export const pageColumnOf = (banner) => banner.parentElement.parentElement;
