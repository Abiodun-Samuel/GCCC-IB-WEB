import { Images } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { Link } from '@/components/ui/Link/Link';
import { PageHeader } from '@/components/ui/PageHeader/PageHeader';
import { TabLabel } from '@/components/ui/Tabs/TabLabel';
import { Tabs } from '@/components/ui/Tabs/Tabs';
import { useLeaveGuard } from '@/hooks/useLeaveGuard';
import { useManagedPhotos } from '../api/useManagedPhotos';
import { SectionPhotos } from '../components/manage/SectionPhotos';
import { usePhotoUploads } from '../hooks/usePhotoUploads';
import { SECTIONS } from '../utils/sections';

/** The open section, kept in the address: the gallery without one. */
function useSection() {
  const [params, setParams] = useSearchParams();
  const section = SECTIONS.find(({ id }) => id === params.get('section')) ?? SECTIONS[0];
  const open = (id) => setParams(id === SECTIONS[0].id ? {} : { section: id }, { replace: true });
  return [section, open];
}

/**
 * The website's photos, for admins and super admins (owner, 2026-12-28:
 * "create a dashboard feature where images to display can be uploaded -
 * gallery, about and hero section"; ADR 0063). Uploads go on while another
 * section is open, and leaving the page meanwhile is asked about first.
 */
export function WebsitePhotosPage() {
  const [section, openSection] = useSection();
  const { photos, counts, limit, error, reload } = useManagedPhotos(section.id);
  const uploads = usePhotoUploads();
  const guard = useLeaveGuard(uploads.uploading);

  return (
    <>
      <PageHeader
        title="Website photos"
        icon={Images}
        description="What visitors see on the homepage. Changes show at once."
        actions={
          <Link to="/" variant="button" buttonVariant="secondary">
            Open the homepage
          </Link>
        }
      />
      <Tabs
        label="Where the photos show"
        selectedKey={section.id}
        onSelectionChange={openSection}
        items={SECTIONS.map((item) => ({
          id: item.id,
          label: <TabLabel label={item.label} count={counts?.[item.id]} noun={counts?.[item.id] === 1 ? 'photo' : 'photos'} />,
          content: <SectionPhotos section={item} photos={photos} limit={limit} error={error} onRetry={reload} uploads={uploads} />,
        }))}
      />
      <ConfirmDialog
        title="Leave while photos are uploading?"
        message="Those not up yet won’t be added."
        confirmLabel="Leave"
        cancelLabel="Stay"
        isOpen={guard.asking}
        onOpenChange={(open) => !open && guard.stay()}
        onConfirm={guard.leave}
      />
    </>
  );
}
