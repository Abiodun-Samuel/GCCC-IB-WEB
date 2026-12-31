import { errorMessage } from '@/lib/api/errorMessage';
import { isApiError } from '@/lib/api/errors';
import { MAX_PICTURE_BYTES, PICTURE_TYPES } from '@/lib/files/pictures';
import { loadPhoto, wholePhoto } from '@/lib/files/squareImage';

/** The longest side a photo goes up with: past the largest copy visitors get (1,600), so nothing is lost. */
const LONGEST = 2560;

/** Why a chosen file can't be a photo, in words for the person who chose it. */
class UnusablePhoto extends Error {
  name = 'UnusablePhoto';
}

/**
 * A chosen photo ready to go up: as it is, or made smaller first when it's
 * over 5 MB or has more pixels than any screen shows (a camera's own files).
 * @param {File} file
 * @returns {Promise<File>}
 * @throws {UnusablePhoto} when it isn't a photo, or can't be read
 */
export async function readyToUpload(file) {
  if (!PICTURE_TYPES.includes(file.type)) throw new UnusablePhoto('Not a JPEG, PNG or WebP photo.');
  let bitmap;
  try {
    bitmap = await loadPhoto(file);
  } catch (cause) {
    throw new UnusablePhoto('This photo couldn’t be read. The file may be damaged.', { cause });
  }
  try {
    const small = file.size <= MAX_PICTURE_BYTES && Math.max(bitmap.width, bitmap.height) <= LONGEST;
    return small ? file : await wholePhoto(bitmap, LONGEST);
  } finally {
    bitmap.close?.();
  }
}

/**
 * Why a photo wasn't added, and whether the same file could go through another
 * time: not when it's the photo itself (422), but when it was the connection or the server.
 * @param {unknown} error
 * @returns {{ reason: string, canRetry: boolean }}
 */
export function uploadProblem(error) {
  if (error instanceof UnusablePhoto) return { reason: error.message, canRetry: false };
  const refused = isApiError(error) && error.status === 422;
  const words = refused ? Object.values(error.fieldErrors)[0]?.[0] : null;
  return { reason: words ?? errorMessage(error), canRetry: !refused };
}

/** What computers keep in folders for themselves: hidden files and Windows' own. */
const isSystemFile = (name) => name.startsWith('.') || /^(?:thumbs\.db|desktop\.ini)$/i.test(name);

/**
 * The files in what was dropped, with those inside folders and the folders
 * in them, so a whole folder of photos can be dropped at once.
 * @param {Iterable<import('react-aria-components').DropItem> | AsyncIterable<import('react-aria-components').DropItem>} items
 * @returns {Promise<File[]>}
 */
export async function droppedPhotos(items) {
  const files = [];
  for await (const item of items) {
    if (item.kind === 'directory') files.push(...(await droppedPhotos(item.getEntries())));
    else if (item.kind === 'file' && !isSystemFile(item.name)) files.push(await item.getFile());
  }
  return files;
}
