import { useEffect } from 'react';
import { useAppName } from '@/lib/brand/appName';

/**
 * Sets the browser tab's title to "{title} | {the church's name}".
 * @param {string} title
 */
export const usePageTitle = (title) => {
  const appName = useAppName();
  useEffect(() => {
    document.title = title ? `${title} | ${appName}` : appName;
  }, [title, appName]);
};
