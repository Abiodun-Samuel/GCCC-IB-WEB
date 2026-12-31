import { Link2 } from 'lucide-react';
import { TextField } from '@/components/ui/FormControls/FormControls';
import { EditorCard } from './EditorCard';

/**
 * Links people can open from the event's page.
 * @param {{ form: { register: Function, errors: object } }} props
 */
export function EventLinksCard({ form: { register, errors } }) {
  return (
    <EditorCard title="Watch and listen" icon={Link2} description="Links people can open, such as a YouTube video or a recording." columns={2}>
      <TextField label="Video link" optional type="url" inputMode="url" placeholder="https://" error={errors.video_url?.message} registration={register('video_url')} />
      <TextField label="Audio link" optional type="url" inputMode="url" placeholder="https://" error={errors.audio_url?.message} registration={register('audio_url')} />
    </EditorCard>
  );
}
