/**
 * What a photo shows, in words: its description, or plain words while it
 * has none (the dashboard marks it as needing one).
 * @param {{ description: string | null }} photo
 */
export const photoWords = (photo) => photo.description ?? 'A photo from the church';
