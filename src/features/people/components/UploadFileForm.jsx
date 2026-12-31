import { FileSpreadsheet, Upload } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button/Button';
import { Checkbox } from '@/components/ui/Checkbox/Checkbox';
import { FileUpload } from '@/components/ui/FileUpload/FileUpload';
import { FormError } from '@/components/ui/FormError/FormError';
import { Panel } from '@/components/ui/Panel/Panel';
import { isApiError } from '@/lib/api/errors';
import { SHEET, acceptOf, listFileProblem } from '@/lib/files/listFile';
import { useCreateUpload, useDownloadTemplate } from '../api/useUploads';

const SHEET_TYPES = acceptOf(SHEET);

/**
 * Step one of an upload: the templates, the file and the consent tick. A file
 * is of first timers, or of members (phase B; phase O: uploaded from
 * Members, admins only), who need only a first name.
 * @param {{ onUploaded: (preview: object) => void, membership?: 'first_timer' | 'member' }} props
 */
export function UploadFileForm({ onUploaded, membership = 'first_timer' }) {
  const template = useDownloadTemplate();
  const upload = useCreateUpload();
  const [file, setFile] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);

  const choose = (chosen) => {
    const problem = listFileProblem(chosen, SHEET);
    setFile(problem ? null : chosen);
    setErrors((current) => ({ ...current, file: problem }));
  };

  const send = () => {
    setFormError(null);
    const found = {
      file: file ? null : (errors.file ?? 'Choose the file to upload.'),
      consent: agreed ? null : 'Confirm everyone in this file agreed to be contacted.',
    };
    setErrors(found);
    if (found.file || found.consent) return;

    upload.mutate(
      { file, membership: membership === 'member' ? membership : undefined },
      {
        onSuccess: onUploaded,
        onError: (error) => {
          const fields = isApiError(error) ? error.fieldErrors : {};
          if (fields.file || fields.consent)
            setErrors({ file: fields.file?.[0], consent: fields.consent?.[0] });
          else setFormError(error);
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <Panel
        icon={FileSpreadsheet}
        title="1. Fill in the template"
        description={
          <>
            {membership === 'member'
              ? 'Only First name is needed; the other columns are optional.'
              : 'First name and Phone are needed; the other columns are optional.'}{' '}
            Save a CSV as “CSV UTF-8”. Up to 2,000 people and 5 MB.
          </>
        }
      >
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => template.mutate('xlsx')}
            loading={template.isPending && template.variables === 'xlsx'}
          >
            Download the Excel template
          </Button>
          <Button
            variant="secondary"
            onClick={() => template.mutate('csv')}
            loading={template.isPending && template.variables === 'csv'}
          >
            Download the CSV template
          </Button>
        </div>
      </Panel>
      <Panel icon={Upload} title="2. Upload it">
        <div className="flex flex-col gap-5">
          <FormError error={formError} />
          <FileUpload
            kind="file"
            label="People file"
            labelVisible={false}
            accept={SHEET_TYPES}
            onSelect={choose}
            fileName={file?.name}
            hint=".xlsx or .csv, up to 5 MB."
            error={errors.file ?? undefined}
            isUploading={upload.isPending}
          />
          <Checkbox isSelected={agreed} onChange={setAgreed} error={errors.consent ?? undefined}>
            Everyone in this file agreed to be contacted
          </Checkbox>
          <Button onClick={send} loading={upload.isPending} className="self-start">
            Upload
          </Button>
        </div>
      </Panel>
    </div>
  );
}
