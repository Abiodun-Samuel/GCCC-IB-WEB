import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { goToSection } from '@/features/homepage';

/**
 * Following a link to one of the homepage's sections (#events) from
 * the frame's header or footer: on the homepage, the section; from another
 * page in the frame (the forms), the homepage at that section.
 * @returns {(id: string, delay?: number) => void} `delay` lets the phone menu close first
 */
export function useSectionLink() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return useCallback(
    (id, delay = 0) => {
      if (pathname !== '/') {
        navigate(`/#${id}`);
        return;
      }
      if (delay > 0) setTimeout(() => goToSection(id), delay);
      else goToSection(id);
    },
    [pathname, navigate],
  );
}
