import { MapPin, Phone, Share2 } from 'lucide-react';
import { TextField } from '@/components/ui/FormControls/FormControls';
import { FormSection } from '@/components/ui/FormSection/FormSection';
import { FormSkeleton } from '@/components/ui/Skeleton/Skeleton';
import { cn } from '@/lib/cn';
import { SOCIAL_NETWORKS } from '@/lib/format/social';

const PLACEHOLDERS = {
  facebook_url: 'https://www.facebook.com/yourchurch',
  instagram_url: 'https://www.instagram.com/yourchurch',
  youtube_url: 'https://www.youtube.com/@yourchurch',
  x_url: 'https://x.com/yourchurch',
  tiktok_url: 'https://www.tiktok.com/@yourchurch',
  telegram_url: 'https://t.me/yourchurch',
};

/**
 * The parts of the church's details (round C2), in screen order: the form and
 * its skeleton are both drawn from this list. A part's `wide` field comes first,
 * across both columns. They're the church's, not the person typing, so the
 * browser isn't asked to fill them in.
 */
const PARTS = [
  {
    title: 'Where it is',
    icon: MapPin,
    fields: [
      { name: 'address', label: 'Address', wide: true },
      { name: 'city', label: 'City' },
      { name: 'postal_code', label: 'Postcode' },
      { name: 'state', label: 'State' },
      { name: 'map_url', label: 'Map link', type: 'url', placeholder: 'https://maps.app.goo.gl/…' },
    ],
  },
  {
    title: 'How to reach it',
    icon: Phone,
    fields: [
      { name: 'contact_phone', label: 'Phone', type: 'tel' },
      { name: 'whatsapp_phone', label: 'WhatsApp number', type: 'tel' },
      { name: 'contact_email', label: 'Email', type: 'email' },
      { name: 'website', label: 'Website', type: 'url', placeholder: 'https://' },
    ],
  },
  {
    title: 'Social media',
    description: 'Paste the link to the church’s page on each.',
    icon: Share2,
    fields: SOCIAL_NETWORKS.map((network) => ({
      name: network.field,
      label: network.label,
      type: 'url',
      placeholder: PLACEHOLDERS[network.field],
    })),
  },
];

/**
 * Where the church is, how to reach it and its social links, for a React Hook
 * Form form built with `withProfile`. They fill every page's footer and the
 * foot of every email.
 * @param {{ register: Function, errors: Record<string, { message?: string } | undefined> }} props
 */
export function ChurchProfileFields({ register, errors }) {
  return PARTS.map(({ fields, ...part }) => (
    <FormSection key={part.title} {...part}>
      {fields.map(({ name, wide, ...field }) => (
        <div key={name} className={cn('min-w-0', wide && 'sm:col-span-full')}>
          <TextField autoComplete="off" error={errors[name]?.message} registration={register(name)} {...field} />
        </div>
      ))}
    </FormSection>
  ));
}

/** ChurchProfileFields while the church's details load: each part's title, and a label over a field per field. */
export function ChurchProfileFieldsSkeleton() {
  return PARTS.map(({ fields, ...part }) => {
    const wide = fields.filter((field) => field.wide).length;
    return (
      <FormSection key={part.title} {...part} columns={1}>
        {wide > 0 && <FormSkeleton fields={wide} button={false} />}
        <FormSkeleton fields={fields.length - wide} columns={2} button={false} />
      </FormSection>
    );
  });
}
