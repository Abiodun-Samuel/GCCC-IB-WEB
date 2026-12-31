import { Component } from 'react';

/* ─── Globe error boundary ───────────────────────────────────────────────────── */
/* Catches the synchronous throw from react-globe.gl when a WebGL context cannot
   be created at render time (context limit hit, GPU blocklisted, accel disabled). */
/* Also wraps the whole globe (ChurchGlobe), so nothing it does can take the page down. */
class GlobeErrorBoundary extends Component {
    state = { hasError: false };

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        if (import.meta.env?.DEV) {
            console.error('Globe failed to render:', error, info);
        }
        this.props.onError?.(error);
    }

    render() {
        if (this.state.hasError) return this.props.fallback ?? null;
        return this.props.children;
    }
}

export default GlobeErrorBoundary;
