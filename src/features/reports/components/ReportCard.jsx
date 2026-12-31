import { useMutation } from '@tanstack/react-query';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';
import { runsChurch, useSession } from '@/app/session';
import { Button } from '@/components/ui/Button/Button';
import { DatePicker } from '@/components/ui/DatePicker/DatePicker';
import { Panel } from '@/components/ui/Panel/Panel';
import { Switch } from '@/components/ui/Switch/Switch';
import { useToast } from '@/components/ui/Toast/Toast';
import { apiDownload } from '@/lib/api/client';
import { errorMessage } from '@/lib/api/errorMessage';
import { saveFile } from '@/lib/files/saveFile';
import { todayIn } from '@/lib/format/format';
import { defaultRange, rangeError } from '../utils/range';

/**
 * One report (phase G): its range of church dates, its own filters
 * (`children`), and Download Excel or Download PDF. The range is checked
 * before asking, as the API checks it; the file is saved as
 * "{title} {from} to {to}.{format}". A report of people as they are today
 * (`dated={false}`, the members, phase O) has no range, and its file is
 * "{title} {today}.{format}". Admins can ask for every detail (phase M):
 * Excel then has everything recorded about each person, saved as
 * "{title}, every detail …"; the PDF keeps to the main columns. A Panel by
 * its round icon (design A), the downloads at its foot.
 * @param {{
 *   icon: import('react').ComponentType<{ className?: string }>,
 *   title: string,
 *   description: string,
 *   endpoint: 'reportFirstTimers' | 'reportMembers',
 *   filters: Record<string, string>,
 *   dated?: boolean,
 *   children: React.ReactNode,
 * }} props `filters`: the chosen filters (empty values are left out).
 */
export function ReportCard({ icon, title, description, endpoint, filters, dated = true, children }) {
  const { me } = useSession();
  const toast = useToast();
  const [range, setRange] = useState(() => defaultRange(me.church.timezone));
  const [error, setError] = useState(null);
  const [everyDetail, setEveryDetail] = useState(false);
  const download = useMutation({
    mutationFn: async (format) => {
      const full = everyDetail && format === 'xlsx';
      const query = Object.fromEntries(
        Object.entries({ ...(dated ? range : {}), ...filters, format, detail: full ? 'full' : '' }).filter(
          ([, value]) => value,
        ),
      );
      const dates = dated ? `${range.from} to ${range.to}` : todayIn(me.church.timezone);
      saveFile(
        await apiDownload(endpoint, { query }),
        `${title}${full ? ', every detail' : ''} ${dates}.${format}`,
      );
    },
    onError: (failure) => toast.error(errorMessage(failure)),
  });

  const start = (format) => {
    const problem = dated ? rangeError(range.from, range.to) : null;
    setError(problem);
    if (!problem) download.mutate(format);
  };
  const busy = (format) => download.isPending && download.variables === format;

  return (
    <Panel
      icon={icon}
      title={title}
      description={description}
      footer={
        <div className="flex flex-wrap gap-3">
          <Button loading={busy('xlsx')} isDisabled={download.isPending} onClick={() => start('xlsx')}>
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            Download Excel
          </Button>
          <Button
            variant="secondary"
            loading={busy('pdf')}
            isDisabled={download.isPending}
            onClick={() => start('pdf')}
          >
            <FileText className="size-4" aria-hidden="true" />
            Download PDF
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {dated && (
            <>
              <DatePicker
                label="From"
                value={range.from}
                onChange={(from) => setRange((current) => ({ ...current, from }))}
                isRequired
              />
              <DatePicker
                label="To"
                value={range.to}
                onChange={(to) => setRange((current) => ({ ...current, to }))}
                error={error ?? undefined}
                isRequired
              />
            </>
          )}
          {children}
        </div>
        {runsChurch(me) && (
          <div className="flex flex-col gap-1">
            <Switch label="Every detail" isSelected={everyDetail} onChange={setEveryDetail} />
            <p className="text-caption text-ink-muted">
              Every field and form answer, in Excel. The PDF keeps to the main columns.
            </p>
          </div>
        )}
      </div>
    </Panel>
  );
}
