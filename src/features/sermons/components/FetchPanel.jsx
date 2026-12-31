import { CircleAlert, CircleCheck, Info, RefreshCw, TriangleAlert } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton/Skeleton';
import { StatusStrip } from '@/components/ui/StatusStrip/StatusStrip';
import { formatDateTime } from '@/lib/format/format';
import { isFetching, isStalled } from '../api/useSermons';

/** Why a fetch stopped, in words; nothing on the website changes when one does. */
const FAILURES = {
  not_configured: 'YouTube isn’t set up: add YOUTUBE_API_KEY and YOUTUBE_CHANNEL_ID to the API’s settings.',
  quota: 'YouTube’s daily limit is used up; press Fetch now tomorrow, or it tries again on Monday.',
  refused: 'YouTube refused the key or the channel. Check YOUTUBE_API_KEY and YOUTUBE_CHANNEL_ID.',
  channel_not_found: 'There’s no YouTube channel with that ID. Check YOUTUBE_CHANNEL_ID.',
  unreachable: 'YouTube didn’t answer. Press Fetch now to try again, or it tries again on Monday.',
  too_large: 'A list on the channel is longer than one fetch reads (5,000 videos).',
  stopped: 'The fetch stopped before it finished. Press Fetch now to try again.',
};

/** The strip's shape while it loads: its edge and icon around a bar for its line. */
export function FetchPanelSkeleton() {
  return (
    <div data-fetch-panel-skeleton="" aria-hidden="true">
      <StatusStrip icon={RefreshCw}>
        <Skeleton as="span" className="inline-block h-3.5 w-96 max-w-full align-middle" />
      </StatusStrip>
    </div>
  );
}

/**
 * How fetching the sermons from YouTube stands (phase K): not set up, under
 * way, how the last fetch went, or never fetched yet. A strip in the state's
 * tone (design A); a stopped fetch is announced at once.
 * The time is fixed, in the church's zone: a ticking "minutes ago" inside this
 * status message would be read out again every minute.
 * @param {{ configured: boolean, fetch: object | null, timeZone: string }} props from GET sermons/fetches/latest
 */
export function FetchPanel({ configured, fetch, timeZone }) {
  if (!configured) {
    return (
      <StatusStrip tone="warning" icon={TriangleAlert} title="YouTube isn’t set up">
        Add YOUTUBE_API_KEY and YOUTUBE_CHANNEL_ID to the API’s settings, then press Fetch now. Until then
        nothing is fetched.
      </StatusStrip>
    );
  }
  if (!fetch) {
    return (
      <StatusStrip tone="info" icon={Info}>
        Not fetched yet. Fetch now brings in the channel’s videos and playlists; after that it fetches every
        Monday morning.
      </StatusStrip>
    );
  }
  if (isFetching(fetch)) {
    return (
      <StatusStrip tone="info" icon={RefreshCw}>
        Fetching the sermons from YouTube…
      </StatusStrip>
    );
  }
  if (isStalled(fetch)) {
    return (
      <StatusStrip tone="warning" icon={TriangleAlert} title="The last fetch never finished">
        It didn’t finish within 15 minutes, so it may have stopped partway. Fetch now starts another.
      </StatusStrip>
    );
  }
  if (fetch.status === 'failed') {
    return (
      <StatusStrip tone="danger" icon={CircleAlert} title="The last fetch stopped">
        {`${FAILURES[fetch.error] ?? FAILURES.stopped} Nothing on the website changed.`}
      </StatusStrip>
    );
  }
  return (
    <StatusStrip tone="success" icon={CircleCheck}>
      {`Last fetched ${formatDateTime(fetch.finished_at, timeZone)}: ${fetch.added} new, ${fetch.removed} removed. It fetches again every Monday morning.`}
    </StatusStrip>
  );
}
