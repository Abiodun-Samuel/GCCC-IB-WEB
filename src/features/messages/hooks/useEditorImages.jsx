import { useUploadEmailImage } from '../api/useEmailImages';
import { EmailImageLibrary } from '../components/EmailImageLibrary';
import { PICTURE_TYPES, pictureFileProblem } from '../utils/pictureFile';
import { isApiError } from '@/lib/api/errors';
import { errorMessage } from '@/lib/api/errorMessage';

/** What to say when an upload fails: the API's reason for the file when it gives one. */
const uploadProblem = (error) => (isApiError(error) && error.fieldErrors.image?.[0]) || errorMessage(error);

/**
 * Where a message editor's pictures come from (phase B, spec 17.4), for
 * RichTextEditor's `images`: uploads go to the library (checked here first),
 * and the library's pictures can be picked.
 * @returns {import('@/components/ui/RichTextEditor/InsertImageDialog').PictureSource}
 */
export function useEditorImages() {
  const upload = useUploadEmailImage();

  return {
    accept: PICTURE_TYPES,
    upload: async (file) => {
      const problem = pictureFileProblem(file);
      if (problem) throw new Error(problem);
      try {
        const stored = await upload.mutateAsync(file);
        return { url: stored.url, width: stored.width };
      } catch (failure) {
        throw new Error(uploadProblem(failure), { cause: failure });
      }
    },
    renderLibrary: (props) => <EmailImageLibrary {...props} />,
  };
}
