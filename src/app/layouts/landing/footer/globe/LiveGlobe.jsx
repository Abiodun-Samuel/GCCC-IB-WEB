import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, Suspense, lazy } from 'react';
import { motion as Motion, useInView } from 'framer-motion';
import { MapPin } from 'lucide-react';
import GlobeErrorBoundary from './GlobeErrorBoundary';
import { BRAND, BRAND_RGB } from '@/features/homepage/components/shared/AnimatedBackground';

/*
 * The spinning globe (the old site’s), on its own so ChurchGlobe can
 * mount it only as it nears the screen: three.js (about 560 KB gzipped) and
 * the two earth pictures are fetched then, never with the page. It's drawn only
 * while it's on the screen: it's under every page of the website, and drawing it
 * out of sight would slow the page and use up a phone's battery. Without WebGL,
 * or when it fails, the old static fallback shows instead.
 */

/* ─── WebGL capability detection (cached, frees its probe context) ───────────── */
let _webglSupport = null;
const isWebGLAvailable = () => {
    if (_webglSupport !== null) return _webglSupport;
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    try {
        const canvas = document.createElement('canvas');
        const gl =
            window.WebGLRenderingContext &&
            (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
        _webglSupport = !!gl;
        if (gl && gl.getExtension) {
            gl.getExtension('WEBGL_lose_context')?.loseContext?.();
        }
    } catch {
        _webglSupport = false;
    }
    return _webglSupport;
};

/* ─── Container size hook ────────────────────────────────────────────────────── */
function useContainerSize(ref) {
    const [size, setSize] = useState(0);
    const rafRef = useRef(null);

    useLayoutEffect(() => {
        if (ref.current) setSize(ref.current.offsetWidth);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const measure = () => {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = requestAnimationFrame(() => setSize(el.offsetWidth));
        };
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => { ro.disconnect(); cancelAnimationFrame(rafRef.current); };
    }, [ref]);

    return size;
}

/* ─── Globe ──────────────────────────────────────────────────────────────────── */
const GlobeGL = lazy(() => import('react-globe.gl'));

const IBADAN_LAT = 7.44;
const IBADAN_LNG = 3.89;

/** The pin over Ibadan (the old site's coordinates), labelled with the church's name. */
const pinData = (name) => [{ lat: IBADAN_LAT, lng: IBADAN_LNG, label: name, size: 0.55, color: BRAND }];
const RING_DATA = [{ lat: IBADAN_LAT, lng: IBADAN_LNG, maxR: 4, propagationSpeed: 1.6, repeatPeriod: 850 }];
const RING_COLOR_FN = () => BRAND;
const POINT_ALTITUDE = 0.02;

/**
 * The globe's controls: it turns by itself, slowly, unless the system asks for
 * reduced motion; nobody zooms or pans it.
 * @param {{ autoRotate?: boolean, autoRotateSpeed?: number, enableZoom?: boolean, enablePan?: boolean }} controls three.js OrbitControls
 * @param {boolean} reducedMotion
 */
export function setUpControls(controls, reducedMotion) {
    controls.autoRotate = !reducedMotion;
    controls.autoRotateSpeed = 0.55;
    controls.enableZoom = false;
    controls.enablePan = false;
}

/* ─── Static fallback (no WebGL / context failure) ───────────────────────────── */
const GlobeFallback = memo(({ name, place }) => (
    <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        role="img"
        aria-label={[name, place].filter(Boolean).join(', ')}
    >
        <div
            className="relative rounded-full flex items-center justify-center"
            style={{
                width: '62%',
                aspectRatio: '1 / 1',
                background: `radial-gradient(circle at 35% 30%, rgba(${BRAND_RGB},0.22), rgba(2,12,24,0.95) 70%)`,
                border: `1px solid rgba(${BRAND_RGB},0.30)`,
                boxShadow: `0 0 60px rgba(${BRAND_RGB},0.18), inset 0 0 40px rgba(${BRAND_RGB},0.10)`,
            }}
        >
            <MapPin size={26} style={{ color: BRAND }} aria-hidden />
        </div>
        <div
            className="mt-5 flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-md"
            style={{ background: 'rgba(2,12,24,0.90)', border: `1px solid rgba(${BRAND_RGB},0.30)` }}
        >
            <span
                className="w-2 h-2 rounded-full animate-pulse shrink-0"
                style={{ background: BRAND, boxShadow: `0 0 8px ${BRAND}` }}
            />
            {place && <span className="text-white/80 text-xs font-medium whitespace-nowrap">{place}</span>}
        </div>
    </div>
));
GlobeFallback.displayName = 'GlobeFallback';

/**
 * @param {{ name: string, place?: string | null }} props the church's name and where it is, for the pin and its label
 */
const LiveGlobe = memo(({ name, place }) => {
    const pins = useMemo(() => pinData(name), [name]);
    const wrapRef = useRef(null);
    const globeRef = useRef(null);
    const size = useContainerSize(wrapRef);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const webglOK = useMemo(() => isWebGLAvailable(), []);
    const onScreen = useInView(wrapRef);

    useEffect(() => {
        const globe = globeRef.current;
        if (!ready || !globe) return;
        if (onScreen) globe.resumeAnimation();
        else globe.pauseAnimation();
    }, [ready, onScreen]);

    useEffect(() => {
        if (!ready || !globeRef.current) return;
        globeRef.current.pointOfView({ lat: IBADAN_LAT, lng: IBADAN_LNG, altitude: 2.1 }, 1400);
    }, [ready]);

    // Dispose the WebGL renderer on unmount so HMR / route changes do not leak
    // contexts until the browser hits its per-page limit.
    useEffect(() => () => {
        const g = globeRef.current;
        if (!g) return;
        try {
            const renderer = g.renderer?.();
            renderer?.dispose?.();
            renderer?.forceContextLoss?.();
        } catch {
            /* renderer already gone */
        }
    }, []);

    const setGlobeRef = useCallback(el => {
        globeRef.current = el;
        if (!el) return;
        setUpControls(el.controls(), window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    }, []);

    const handleReady = useCallback(() => setReady(true), []);
    const handleGlobeError = useCallback(() => setFailed(true), []);

    const showFallback = !webglOK || failed;

    return (
        <div
            ref={wrapRef}
            className="relative w-full"
            style={{ aspectRatio: '1 / 1', maxWidth: 'min(560px, 100%)', margin: '0 auto', willChange: 'transform', contain: 'layout style' }}
        >
            {showFallback ? (
                <GlobeFallback name={name} place={place} />
            ) : (
                <>
                    {(!ready || size === 0) && (
                        <div className="absolute inset-0 flex items-center justify-center z-10" role="status" aria-label="Loading the globe">
                            <div className="w-10 h-10 rounded-full border-2 border-white/10 animate-spin" style={{ borderTopColor: BRAND }} />
                        </div>
                    )}
                    {size > 0 && (
                        <GlobeErrorBoundary onError={handleGlobeError} fallback={<GlobeFallback name={name} place={place} />}>
                            <Suspense fallback={null}>
                                <GlobeGL
                                    ref={setGlobeRef}
                                    width={size} height={size}
                                    backgroundColor="rgba(0,0,0,0)"
                                    globeImageUrl="/images/globe/earth-blue-marble.jpg"
                                    bumpImageUrl="/images/globe/earth-topology.png"
                                    atmosphereColor={BRAND}
                                    atmosphereAltitude={0.20}
                                    pointsData={pins}
                                    pointAltitude={POINT_ALTITUDE}
                                    pointRadius="size"
                                    pointColor="color"
                                    pointLabel="label"
                                    ringsData={RING_DATA}
                                    ringColor={RING_COLOR_FN}
                                    ringMaxRadius="maxR"
                                    ringPropagationSpeed="propagationSpeed"
                                    ringRepeatPeriod="repeatPeriod"
                                    enablePointerInteraction
                                    animateIn={false}
                                    onGlobeReady={handleReady}
                                />
                            </Suspense>
                        </GlobeErrorBoundary>
                    )}
                    {ready && (
                        <Motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 1.2, duration: 0.55 }}
                            className="absolute bottom-[12%] right-[4%] flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-md pointer-events-none"
                            style={{ background: 'rgba(2,12,24,0.90)', border: `1px solid rgba(${BRAND_RGB},0.30)` }}
                            aria-hidden="true"
                        >
                            <span className="w-2 h-2 rounded-full animate-pulse shrink-0" style={{ background: BRAND, boxShadow: `0 0 8px ${BRAND}` }} />
                            {place && <span className="text-white/80 text-xs font-medium whitespace-nowrap">{place}</span>}
                        </Motion.div>
                    )}
                </>
            )}
        </div>
    );
});
LiveGlobe.displayName = 'LiveGlobe';

export default LiveGlobe;
