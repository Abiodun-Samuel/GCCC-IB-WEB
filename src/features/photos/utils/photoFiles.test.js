import { describe, expect, test } from 'vitest';
import { descriptionFrom, inNameOrder } from './photoFiles';

describe('a photo’s description, from its file name', () => {
  test.each([
    ['01 Three women with arms linked, smiling.jpg', 'Three women with arms linked, smiling'],
    ['12_choir-singing.JPG', 'Choir singing'],
    ['The choir, Christmas 2026.webp', 'The choir, Christmas 2026'],
    ['2 friends laughing.png', '2 friends laughing'],
    ['(3) Baptism.jpeg', 'Baptism'],
    ['Pastor  and   family.v2.jpg', 'Pastor and family.v2'],
  ])('%s', (name, words) => {
    expect(descriptionFrom(name)).toBe(words);
  });

  test.each([
    'IMG_2041.jpg',
    'IMG-20261201-WA0007.jpg',
    'DSC_0012.JPG',
    'PXL_20261201_101010123.jpg',
    'WhatsApp Image 2026-12-01 at 10.22.33 AM.jpeg',
    'WhatsApp Image 2026-12-01 at 10.22.33 (1).jpeg',
    'Screenshot 2026-12-01 101112.png',
    'P1010012.JPG',
    'FB_IMG_1670000000000.jpg',
    'image0.jpeg',
    '20261201_101010.jpg',
    '7f3a9c21-55d0-4c1e-9f0b-0a1b2c3d4e5f.webp',
    'photo.jpg',
    '.jpg',
  ])('%s says nothing, so the photo needs one', (name) => {
    expect(descriptionFrom(name)).toBe('');
  });

  test('is cut to what the server takes', () => {
    expect(descriptionFrom(`${'word '.repeat(60)}.jpg`).length).toBeLessThanOrEqual(200);
  });
});

describe('photos chosen together', () => {
  test('go up in the order their names count, as a folder lists them', () => {
    const files = ['10 Choir.jpg', '2 Baptism.jpg', '01 Welcome.jpg'].map((name) => ({ name }));

    expect(inNameOrder(files).map((file) => file.name)).toEqual(['01 Welcome.jpg', '2 Baptism.jpg', '10 Choir.jpg']);
    expect(files[0].name).toBe('10 Choir.jpg');
  });
});
