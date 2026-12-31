import { photoWords } from './photoWords';

/** A gallery photo's own address: the gallery with it open. */
export const photoLink = (id) => `${window.location.origin}/gallery?photo=${encodeURIComponent(id)}`;

/**
 * Shares a photo's link with the device's own menu (WhatsApp, Messages …), or
 * copies it where there's no such menu.
 * @param {{ id: string, description: string | null }} photo
 * @returns {Promise<string | null>} what to tell them, or null when the device's menu already has
 */
export async function sharePhoto(photo) {
  const url = photoLink(photo.id);
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: photoWords(photo), url });
      return null;
    } catch (error) {
      // They closed the menu without choosing.
      if (error?.name === 'AbortError') return null;
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'Link copied';
  } catch {
    return 'Couldn’t copy the link. Copy it from the address bar.';
  }
}
