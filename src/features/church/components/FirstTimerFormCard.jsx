import {
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileImage,
  Link2,
  Maximize2,
  Printer,
  QrCode as QrCodeIcon,
  SlidersHorizontal,
} from 'lucide-react';
import { useId, useState } from 'react';
import { runsChurch, useSession } from '@/app/session';
import { Button, buttonClasses } from '@/components/ui/Button/Button';
import { Card } from '@/components/ui/Card/Card';
import { CONTROL_HEIGHT, FOCUS_RING, TOUCH_HEIGHT } from '@/components/ui/controlSize';
import { DropdownMenu } from '@/components/ui/DropdownMenu/DropdownMenu';
import { IconBadge } from '@/components/ui/IconBadge/IconBadge';
import { Link } from '@/components/ui/Link/Link';
import { Modal } from '@/components/ui/Modal/Modal';
import { QrCode } from '@/components/ui/QrCode/QrCode';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { couldNotLoad } from '@/lib/api/queries';
import { cn } from '@/lib/cn';
import { useFirstTimerFormSettings } from '../api/useFirstTimerFormSettings';
import { useFormSharing } from '../hooks/useFormSharing';

const TITLE = 'First-timer form';
const SETTINGS = '/dashboard/settings/first-timer-form';

// The code beside the words, then the link and the buttons: under both on a phone, beside the code from 640px.
const LAYOUT = 'grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-4 sm:gap-x-6 sm:gap-y-3.5';
const CODE = 'size-20 self-start sm:row-span-2 sm:size-36';
const REST = 'col-span-2 flex min-w-0 flex-col gap-3 self-start sm:col-span-1 sm:col-start-2';
// Two by two on a phone, where each is a thumb wide; in a row from 640px.
const BUTTONS = 'grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-2';

/** A web address as people read it: without "https://". */
const shortUrl = (url) => url.replace(/^https?:\/\//, '');

/** The code large enough to scan from the other side of a phone, a laptop or a screen at the door. */
function LargeCode({ url, rows, qrTitle, onClose }) {
  return (
    <Modal title={TITLE} isOpen onOpenChange={(open) => !open && onClose()} className="sm:max-w-fit">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="w-[min(78vw,60dvh)] overflow-hidden rounded-control border border-line">
          <QrCode rows={rows} title={qrTitle} />
        </div>
        <p className="text-ui text-ink-muted">
          Scan it with your phone’s camera, or open
          <br />
          <span className="font-semibold break-all text-ink">{shortUrl(url)}</span>
        </p>
      </div>
    </Modal>
  );
}

/** The card's one round title icon (design A); a phone keeps its room for the words beside the code. */
const titleIcon = <IconBadge icon={QrCodeIcon} shape="round" tone="brand" className="hidden sm:inline-flex" />;

/** The title and its line, by the round icon. */
function Heading({ id, line }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      {titleIcon}
      <div className="min-w-0">
        <h2 id={id} className="text-section font-semibold text-ink">
          {TITLE}
        </h2>
        <p className="mt-0.5 text-ui text-ink-muted">{line}</p>
      </div>
    </div>
  );
}

/** The card's words, there from the start: only the code and the link load. */
function Intro({ id }) {
  return (
    <div className="min-w-0 self-center sm:self-end">
      <Heading id={id} line="Let a visitor scan the code, or send them the link." />
    </div>
  );
}

function Loading({ titleId, mayEdit }) {
  return (
    <>
      <Skeleton className={CODE} />
      <Intro id={titleId} />
      <div aria-hidden="true" className={REST}>
        <Skeleton control="md" className="w-full" />
        <div className={BUTTONS}>
          <Skeleton control="md" className="sm:w-28" />
          <Skeleton control="md" className="sm:w-24" />
          <Skeleton control="md" className={cn('sm:w-38', !mayEdit && 'col-span-2')} />
          {mayEdit && <Skeleton control="md" className="sm:w-22 xl:ml-auto" />}
        </div>
      </div>
    </>
  );
}

function Ready({ titleId, form, churchName, mayEdit }) {
  const [enlarged, setEnlarged] = useState(false);
  const {
    url,
    qr: { rows },
  } = form;
  const sharing = useFormSharing({ url, rows });
  const qrTitle = `QR code for ${churchName}’s first-timer form`;

  return (
    <>
      <button
        type="button"
        onClick={() => setEnlarged(true)}
        aria-label="Show the code larger"
        className={cn('cursor-pointer overflow-hidden rounded-control border border-line transition-colors hover:border-line-strong', FOCUS_RING, CODE)}
      >
        {/* The button says what it is; the enlarged one is the image to read. */}
        <span aria-hidden="true">
          <QrCode rows={rows} title={qrTitle} />
        </span>
      </button>
      <Intro id={titleId} />
      <div className={REST}>
        <div className={cn('flex min-w-0 items-center rounded-control border border-line bg-surface-muted pl-3', CONTROL_HEIGHT.md, TOUCH_HEIGHT)}>
          <Link2 className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate px-2.5 text-ui text-ink">{shortUrl(url)}</span>
          <Button variant="ghost" size="sm" onClick={sharing.copyLink} className="shrink-0">
            <Copy className="size-4" aria-hidden="true" />
            Copy link
          </Button>
        </div>
        <div className={BUTTONS}>
          <Button variant="soft" onClick={() => setEnlarged(true)} aria-label="Enlarge code">
            <Maximize2 className="size-4" aria-hidden="true" />
            Enlarge
          </Button>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Open form (opens in a new tab)" className={buttonClasses('secondary', 'md')}>
            <ExternalLink className="size-4" aria-hidden="true" />
            Open
          </a>
          <DropdownMenu
            trigger={
              <>
                <Download className="size-4" aria-hidden="true" />
                Download
                <ChevronDown className="size-4" aria-hidden="true" />
              </>
            }
            triggerLabel="Download code"
            triggerClassName={cn(buttonClasses('secondary', 'md'), !mayEdit && 'col-span-2')}
            items={[
              { id: 'svg', label: 'SVG, for print', icon: Printer, onAction: sharing.downloadSvg },
              { id: 'png', label: 'PNG, for screens', icon: FileImage, onAction: sharing.downloadPng },
            ]}
          />
          {mayEdit && (
            <Link to={SETTINGS} variant="button" buttonVariant="secondary" aria-label="Edit form" className="xl:ml-auto">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Edit
            </Link>
          )}
        </div>
      </div>
      {enlarged && <LargeCode url={url} rows={rows} qrTitle={qrTitle} onClose={() => setEnlarged(false)} />}
    </>
  );
}

/**
 * The first-timer form, ready to hand to a visitor (phase Q; owner,
 * 2026-12-16, item 8): its code to enlarge and scan, its link to copy or
 * open, the code to download, and, for admins, its settings. For whoever
 * adds first timers.
 */
export function FirstTimerFormCard({ className }) {
  const { me } = useSession();
  const titleId = useId();
  const settings = useFirstTimerFormSettings();
  const mayEdit = runsChurch(me);

  if (!settings.isPending && couldNotLoad(settings)) {
    return (
      <Card aria-labelledby={titleId} className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
        <Heading id={titleId} line="We couldn’t load its link and code." />
        <Button variant="secondary" loading={settings.isFetching} onClick={() => settings.refetch()}>
          Try again
        </Button>
      </Card>
    );
  }

  return (
    <Card aria-labelledby={titleId} aria-busy={settings.isPending} className={cn(LAYOUT, className)}>
      {settings.isPending ? <Loading titleId={titleId} mayEdit={mayEdit} /> : <Ready titleId={titleId} form={settings.data} churchName={me.church.name} mayEdit={mayEdit} />}
    </Card>
  );
}
