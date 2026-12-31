import { useState, useLayoutEffect, useCallback } from 'react';

/**
 * Whether the page is scrolled past the header's shadow line, and past the
 * point where Back to top shows. The page never glides on its own (no
 * `scroll-behavior: smooth` on the page): moving between pages jumps to their
 * top, and the homepage's own links glide through goToSection.
 */
export function useScrollState({
    topOffset = 50,
    backToTopOffset = 500,
} = {}) {
    const [scrolled, setScrolled] = useState(false);
    const [showBackToTop, setShowBackToTop] = useState(false);

    const handleScroll = useCallback(() => {
        const scrollPosition = window.pageYOffset;

        setScrolled(scrollPosition > topOffset);
        setShowBackToTop(scrollPosition > backToTopOffset);
    }, [topOffset, backToTopOffset]);

    useLayoutEffect(() => {
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, [handleScroll]);

    return { scrolled, showBackToTop };
}
