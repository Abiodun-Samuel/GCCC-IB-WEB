import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast/Toast';
import { plural } from '@/lib/format/format';
import { useRefreshPhotos, useUploadPhoto } from '../api/useManagedPhotos';
import { descriptionFrom, inNameOrder } from '../utils/photoFiles';
import { readyToUpload, uploadProblem } from '../utils/photoUpload';

const NOTHING = Object.freeze({ total: 0, done: 0, failed: [] });

/** @typedef {{ section: object, albumId: string | null, file: File }} Job */
/** @typedef {Job & { reason: string, canRetry: boolean }} FailedUpload */

/**
 * Uploading many photos: one after another, so they keep their order and a
 * phone holds one at a time. More can be added meanwhile. One that fails
 * doesn't stop the rest; each is kept with why.
 * @returns {{
 *   uploading: boolean, total: number, done: number, failed: FailedUpload[],
 *   add: (section: { id: string, phrase: string }, files: File[], options: { albumId: string | null, room: number, limit: number }) => void,
 *   retry: () => void,
 *   dismiss: () => void,
 * }}
 */
export function usePhotoUploads() {
  const upload = useUploadPhoto();
  const refresh = useRefreshPhotos();
  const toast = useToast();
  const [batch, setBatch] = useState(NOTHING);
  const [uploading, setUploading] = useState(false);
  const waiting = useRef(/** @type {Job[]} */ ([]));
  const running = useRef(false);

  // Leaving the page (it asks first) stops after the photo that's going up.
  useEffect(
    () => () => {
      waiting.current = [];
    },
    [],
  );

  const send = async ({ section, albumId, file }) =>
    upload.mutateAsync({ section: section.id, albumId, file: await readyToUpload(file), description: descriptionFrom(file.name) });

  const run = async () => {
    running.current = true;
    setUploading(true);
    let added = 0;
    while (waiting.current.length > 0) {
      const job = waiting.current.shift();
      let problem = null;
      try {
        await send(job);
        added += 1;
      } catch (error) {
        problem = { ...job, ...uploadProblem(error) };
      }
      setBatch(({ total, done, failed }) => ({ total, done: done + 1, failed: problem ? [...failed, problem] : failed }));
    }
    running.current = false;
    setUploading(false);
    if (added > 0) {
      toast.success(`${plural(added, 'photo', 'photos')} added`);
      refresh();
    }
  };

  /** Adds to what's under way, or starts afresh, without the last time's failures. */
  const start = (jobs, failed = []) => {
    waiting.current.push(...jobs);
    setBatch((old) => {
      const before = running.current ? old : NOTHING;
      return { ...before, total: before.total + jobs.length, failed: [...before.failed, ...failed] };
    });
    if (!running.current && jobs.length > 0) run();
  };

  const add = (section, files, { albumId, room, limit }) => {
    const queued = waiting.current.filter((job) => job.section.id === section.id).length;
    const jobs = inNameOrder(files).map((file) => ({ section, albumId, file }));
    const fits = Math.max(0, room - queued);
    start(
      jobs.slice(0, fits),
      jobs.slice(fits).map((job) => ({ ...job, reason: `${section.phrase} has ${limit} photos at most. Delete one first.`, canRetry: false })),
    );
  };

  return {
    uploading,
    ...batch,
    add,
    retry: () => start(batch.failed.filter((job) => job.canRetry).map(({ section, albumId, file }) => ({ section, albumId, file }))),
    dismiss: () => setBatch(NOTHING),
  };
}
