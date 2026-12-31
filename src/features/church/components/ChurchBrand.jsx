import { useEffect } from 'react';
import { setAppName } from '@/lib/brand/appName';
import { useChurchProfile } from '../api/useChurchProfile';

/** Keeps the app's name (page titles) in step with the church's name (round C2). Renders nothing. */
export function ChurchBrand() {
  const profile = useChurchProfile();
  const name = profile.data?.name;

  useEffect(() => {
    setAppName(name);
  }, [name]);

  return null;
}
