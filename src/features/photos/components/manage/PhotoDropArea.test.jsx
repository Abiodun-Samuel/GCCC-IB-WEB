import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { renderWithApp } from '@/test/render';
import { PhotoDropArea } from './PhotoDropArea';

const photo = new File(['x'], '01 Choir.jpg', { type: 'image/jpeg' });

/** What a browser hands over for something dropped from the computer. */
const dropped = (entry) => ({
  dataTransfer: {
    types: ['Files'],
    files: [photo],
    items: [{ kind: 'file', type: '', getAsFile: () => photo, webkitGetAsEntry: () => entry }],
    effectAllowed: 'all',
    dropEffect: 'copy',
  },
});

const aFolder = (readEntries) => ({ isFile: false, isDirectory: true, name: 'gallery', createReader: () => ({ readEntries }) });

async function dropOn(entry) {
  const onFiles = vi.fn();
  renderWithApp({ routeList: [{ path: '/', element: <PhotoDropArea onFiles={onFiles} /> }] });
  const area = await screen.findByText('Drop photos here, as many as you like');
  fireEvent.dragEnter(area, dropped(entry));
  fireEvent.drop(area, dropped(entry));
  return onFiles;
}

test('a folder’s photos are taken', async () => {
  const reads = [[{ isFile: true, isDirectory: false, name: photo.name, file: (done) => done(photo) }], []];
  const onFiles = await dropOn(aFolder((done) => done(reads.shift())));

  await waitFor(() => expect(onFiles).toHaveBeenCalledWith([photo]));
});

test('a folder that can’t be read says so', async () => {
  const onFiles = await dropOn(aFolder((_, fail) => fail(new DOMException('gone', 'NotFoundError'))));

  expect(await screen.findByText('That couldn’t be read. Open the folder and choose the photos instead.')).toBeInTheDocument();
  expect(onFiles).not.toHaveBeenCalled();
});
