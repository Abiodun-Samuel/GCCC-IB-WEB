import { useCallback } from 'react';
import { AnimatePresence, motion as Motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { Button } from '@/components/ui/Button/Button';
import { scrollBehavior } from '@/features/homepage';
import { useScrollState } from './useScrollState';

/**
 * The old homepage's "Back to top" button: it rises in once the page is
 * scrolled past 500px, clear of a phone's notch and home bar, and jumps
 * rather than glides under reduced motion.
 */
const BackToTop = () => {
  const { showBackToTop } = useScrollState();

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  }, []);

  return (
    <AnimatePresence>
      {showBackToTop && (
        <Motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2 }}
          className="fixed right-[max(2rem,env(safe-area-inset-right))] bottom-[max(2rem,env(safe-area-inset-bottom))] z-50"
        >
          <Button size="icon" onClick={scrollToTop} aria-label="Back to top" className="size-10 shadow">
            <ArrowUp className="size-5" aria-hidden="true" />
          </Button>
        </Motion.div>
      )}
    </AnimatePresence>
  );
};

export default BackToTop;
