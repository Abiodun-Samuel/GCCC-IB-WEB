import { Alert } from '@/components/ui/Alert/Alert';
import { Button } from '@/components/ui/Button/Button';
import { Checkbox } from '@/components/ui/Checkbox/Checkbox';
import { FileUpload } from '@/components/ui/FileUpload/FileUpload';
import { FormField } from '@/components/ui/FormField/FormField';
import { RecipientChips } from '@/components/ui/RecipientChips/RecipientChips';
import { Textarea } from '@/components/ui/Textarea/Textarea';
import { plural } from '@/lib/format/format';
import { SHEET_OR_TEXT, acceptOf } from '@/lib/files/listFile';
import { useSkipReasons } from '../hooks/useSkipReasons';
import { foundWords, problemWords } from '../utils/emailList';
import { WillGetIt } from './WillGetIt';

const ACCEPT = acceptOf(SHEET_OR_TEXT);

/** What the last addition brought: how many, and what in it isn't an address. */
function Found({ found }) {
  const { problemCount } = found;
  if (problemCount === 0) return <Alert variant={found.added === 0 ? 'info' : 'success'}>{foundWords(found)}</Alert>;

  return (
    <Alert variant="warning" title={foundWords(found)}>
      <span className="wrap-anywhere">
        {problemCount === 1 ? 'This isn’t an email address, so it’s' : `These ${problemCount} aren’t email addresses, so they’re`} left out: {problemWords(found)}.
      </span>
    </Alert>
  );
}

/** Every address on the list, whoever won't get it first, so they're seen without scrolling. */
function Listed({ list }) {
  const reasons = useSkipReasons();
  const { entries } = list;
  const wontGetIt = entries.filter((entry) => entry.skip_reason);
  const chips = [...wontGetIt, ...entries.filter((entry) => !entry.skip_reason)].map((entry) => ({
    id: entry.email,
    name: entry.email,
    detail: entry.person?.name ?? entry.first_name ?? undefined,
    problem: entry.skip_reason ? (reasons[entry.skip_reason] ?? entry.skip_reason) : undefined,
  }));

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="w-full">
        <RecipientChips label="The list" recipients={chips} onRemove={list.remove} />
      </div>
      <Button variant="ghost" size="sm" onClick={list.clear}>
        Clear the list
      </Button>
    </div>
  );
}

/**
 * The addresses an admin's email goes to (ADR 0064): typed or pasted, or
 * read from a file, checked by the API as they're added, with who won't get
 * it and why, and the tick that everyone on the list agreed.
 * @param {{ list: ReturnType<typeof import('../hooks/useEmailList').useEmailList>, agreedTo?: string }} props
 *   `agreedTo`: what the tick says they agreed to (the newsletter, ADR 0067)
 */
export function EmailListField({ list, agreedTo = 'to be emailed by the church' }) {
  const { entries, found, error, adding } = list;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-start gap-3">
        <div className="w-full">
          <FormField label="Email addresses" hint="Type or paste them, with a comma, a space or a new line between." error={error.text}>
            {({ inputId, describedBy, invalid }) => (
              <Textarea
                id={inputId}
                aria-describedby={describedBy}
                invalid={invalid}
                value={list.text}
                onChange={(event) => list.type(event.target.value)}
                placeholder="ada@example.com, Ben Eze <ben@example.com>"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
              />
            )}
          </FormField>
        </div>
        <Button variant="secondary" onClick={list.addTyped} loading={adding === 'text'} disabled={adding === 'file'}>
          Add to the list
        </Button>
      </div>
      <FileUpload
        kind="file"
        label="Or upload a list"
        accept={ACCEPT}
        onSelect={list.addFile}
        isUploading={adding !== null}
        hint="Excel (.xlsx), CSV or text (.txt), up to 5 MB. Head the columns Email and First name, or leave the addresses on their own."
        error={error.file}
      />
      {found && <Found found={found} />}
      {entries.length > 0 && (
        <>
          <WillGetIt count={list.count} of="list" />
          <Listed list={list} />
          <Checkbox isSelected={list.agreed} onChange={list.agree} error={error.consent}>
            {entries.length === 1 ? 'They agreed' : `All ${plural(entries.length, 'person', 'people')} on this list agreed`} {agreedTo}
          </Checkbox>
        </>
      )}
      {error.list && <Alert variant="error">{error.list}</Alert>}
    </div>
  );
}
