import { useToast } from '@/components/ui/Toast/Toast';
import { qrPngBlob, qrSvgMarkup } from '@/lib/files/qrFiles';
import { saveFile } from '@/lib/files/saveFile';

const FILE_NAME = 'first-timer-qr';

/**
 * Handing the first-timer form to visitors: its link copied, and its code
 * saved for print (SVG) or screens (PNG). Each says how it went.
 * @param {{ url: string, rows: string[] }} form
 */
export function useFormSharing({ url, rows }) {
  const toast = useToast();

  return {
    copyLink: async () => {
      try {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied');
      } catch {
        toast.error('Couldn’t copy the link. Select it and copy it yourself.');
      }
    },
    downloadSvg: () => saveFile(new Blob([qrSvgMarkup(rows)], { type: 'image/svg+xml' }), `${FILE_NAME}.svg`),
    downloadPng: async () => {
      try {
        saveFile(await qrPngBlob(rows), `${FILE_NAME}.png`);
      } catch {
        toast.error('We couldn’t make the PNG. Download the SVG instead.');
      }
    },
  };
}
