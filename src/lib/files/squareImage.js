/** The photo's side once redrawn: enough for the largest avatar on a sharp screen. */
export const AVATAR_SIDE = 256;

/** A person's photo (phase R, ADR 0054): the face's side, the whole photo's longest side, and the least it may be. */
export const FACE_SIDE = 320;
export const FULL_LONGEST = 1600;
export const MIN_SIDE = 320;

/**
 * The middle square of a picture, in its own pixels.
 * @param {number} width
 * @param {number} height
 * @returns {{ x: number, y: number, side: number }}
 */
export function squareCrop(width, height) {
  const side = Math.min(width, height);
  return { x: Math.round((width - side) / 2), y: Math.round((height - side) / 2), side };
}

/**
 * The middle of a picture with a box's shape, in the picture's own pixels:
 * what fills the box without stretching (as CSS's `object-fit: cover`).
 * @param {number} width
 * @param {number} height
 * @param {number} boxWidth
 * @param {number} boxHeight
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function coverCrop(width, height, boxWidth, boxHeight) {
  const scale = Math.min(width / boxWidth, height / boxHeight);
  const cropWidth = Math.round(boxWidth * scale);
  const cropHeight = Math.round(boxHeight * scale);
  return {
    x: Math.round((width - cropWidth) / 2),
    y: Math.round((height - cropHeight) / 2),
    width: cropWidth,
    height: cropHeight,
  };
}

/**
 * A picture's size once it fits within `longest` pixels, its shape kept;
 * a smaller one stays as it is.
 * @param {number} width
 * @param {number} height
 * @param {number} [longest]
 * @returns {{ width: number, height: number }}
 */
export function fitWithin(width, height, longest = FULL_LONGEST) {
  const scale = Math.min(1, longest / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Why a photo won't do for a person's photo, or null when it will: the API
 * takes 320 to 1,600 pixels a side, so a very wide or tall one would be too
 * thin once fitted.
 * @param {number} width
 * @param {number} height
 * @returns {string | null}
 */
export function photoProblem(width, height) {
  if (Math.min(width, height) < MIN_SIDE) return 'Choose a photo at least 320 pixels across.';
  const fitted = fitWithin(width, height);
  if (Math.min(fitted.width, fitted.height) < MIN_SIDE) return 'This photo is too narrow. Choose another.';
  return null;
}

/**
 * Reads a chosen photo, turned the right way up: phones save many photos
 * sideways with a note of which way is up.
 * @param {File} file
 * @returns {Promise<ImageBitmap>}
 */
export const loadPhoto = (file) => createImageBitmap(file, { imageOrientation: 'from-image' });

/** A picture shown before it goes up: enough for the largest place it shows on a sharp screen. */
export const PREVIEW_LONGEST = 1280;

/**
 * Reads a chosen picture to show on the device before it goes up, drawn
 * rather than shown from a local (`blob:`) address, which the live site's
 * image rules don't allow. The right way up, and within `longest` pixels so
 * six of them don't hold a phone's memory.
 * @param {File} file
 * @param {number} [longest]
 * @returns {Promise<ImageBitmap>}
 */
export async function loadPreview(file, longest = PREVIEW_LONGEST) {
  const read = await loadPhoto(file);
  const size = fitWithin(read.width, read.height, longest);
  if (size.width === read.width && size.height === read.height) return read;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    canvas.getContext('2d').drawImage(read, 0, 0, size.width, size.height);
    return await createImageBitmap(canvas);
  } finally {
    read.close?.();
  }
}

/** `canvas.toBlob` as a promise: null when the browser can't make that type. */
const toBlob = (canvas, type) => new Promise((resolve) => canvas.toBlob(resolve, type, 0.85));

/**
 * Part of a picture redrawn at a new size, as WebP, or JPEG where the
 * browser can't make WebP. Drawing it again also drops the photo's metadata
 * (where it was taken, the camera).
 * @param {CanvasImageSource} source
 * @param {{ x: number, y: number, width: number, height: number }} from the part, in the source's pixels
 * @param {{ width: number, height: number }} to
 * @param {string} name the file's name, without its extension
 * @returns {Promise<File>}
 */
async function redrawn(source, from, to, name) {
  const canvas = document.createElement('canvas');
  canvas.width = to.width;
  canvas.height = to.height;
  canvas
    .getContext('2d')
    .drawImage(source, from.x, from.y, from.width, from.height, 0, 0, to.width, to.height);

  const webp = await toBlob(canvas, 'image/webp');
  const blob = webp?.type === 'image/webp' ? webp : await toBlob(canvas, 'image/jpeg');
  if (!blob) throw new Error('The photo could not be prepared.');

  return new File([blob], `${name}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: blob.type });
}

/**
 * A chosen photo, ready to upload (2C item 19): its middle square, redrawn
 * at 256 by 256.
 * @param {File} file
 * @returns {Promise<File>}
 */
export async function squareImage(file) {
  const bitmap = await createImageBitmap(file);
  const { x, y, side } = squareCrop(bitmap.width, bitmap.height);
  try {
    return await redrawn(
      bitmap,
      { x, y, width: side, height: side },
      { width: AVATAR_SIDE, height: AVATAR_SIDE },
      'photo',
    );
  } finally {
    bitmap.close?.();
  }
}

/**
 * The whole of a photo redrawn within `longest` pixels, its shape kept.
 * @param {ImageBitmap} bitmap the photo, from loadPhoto
 * @param {number} [longest]
 * @returns {Promise<File>}
 */
export const wholePhoto = (bitmap, longest = FULL_LONGEST) =>
  redrawn(
    bitmap,
    { x: 0, y: 0, width: bitmap.width, height: bitmap.height },
    fitWithin(bitmap.width, bitmap.height, longest),
    'photo',
  );

/**
 * A person's photo, ready to upload (phase R): the whole photo within 1,600
 * pixels, and the framed face at 320 by 320.
 * @param {ImageBitmap} bitmap the photo, from loadPhoto
 * @param {{ x: number, y: number, side: number }} frame the face, in the photo's own pixels
 * @returns {Promise<{ photo: File, face: File }>}
 */
export async function photoFiles(bitmap, frame) {
  const [photo, face] = await Promise.all([
    wholePhoto(bitmap),
    redrawn(
      bitmap,
      { x: frame.x, y: frame.y, width: frame.side, height: frame.side },
      { width: FACE_SIDE, height: FACE_SIDE },
      'face',
    ),
  ]);
  return { photo, face };
}
