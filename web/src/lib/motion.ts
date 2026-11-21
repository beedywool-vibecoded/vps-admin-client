// M3 Expressive motion: springs (stiffness, damping ratio) turned into CSS linear() easings for the
// Web Animations API. Spatial springs move and resize things (they may overshoot a little); effects
// springs fade and recolor (no overshoot). Values from the M3 Expressive motion scheme.

interface Spring {
    stiffness: number;
    damping: number;
}

export const SPRINGS = {
    fastSpatial: { stiffness: 800, damping: 0.6 },
    defaultSpatial: { stiffness: 380, damping: 0.8 },
    slowSpatial: { stiffness: 200, damping: 0.8 },
    fastEffects: { stiffness: 3800, damping: 1 },
    defaultEffects: { stiffness: 1600, damping: 1 },
    slowEffects: { stiffness: 800, damping: 1 },
} satisfies Record<string, Spring>;

export type SpringName = keyof typeof SPRINGS;

/** Position of a unit spring released from 0 towards 1, at time t (seconds). */
function position({ stiffness, damping }: Spring, t: number): number {
    const w0 = Math.sqrt(stiffness);
    if (damping < 1) {
        const wd = w0 * Math.sqrt(1 - damping * damping);
        return 1 - Math.exp(-damping * w0 * t) * (Math.cos(wd * t) + ((damping * w0) / wd) * Math.sin(wd * t));
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}

const cache = new Map<SpringName, { easing: string; duration: number }>();
const supportsLinear = typeof CSS !== 'undefined' && CSS.supports('animation-timing-function', 'linear(0, 1)');

/** Easing and duration (ms) of a spring: settled once within 0.1 % of its target. */
export function spring(name: SpringName): { easing: string; duration: number } {
    const hit = cache.get(name);
    if (hit) return hit;
    const s = SPRINGS[name];
    let end = 0.05;
    // Settling time: the last moment the spring is still 0.1 % away from its target
    for (let t = 0; t < 3; t += 0.002) if (Math.abs(1 - position(s, t)) > 0.001) end = t;
    const steps = 48;
    const points = Array.from({ length: steps + 1 }, (_, i) =>
        (i === steps ? 1 : position(s, (end * i) / steps)).toFixed(4)
    );
    const out = {
        easing: supportsLinear
            ? `linear(${points.join(', ')})`
            : s.damping < 1
              ? 'cubic-bezier(0.34, 1.4, 0.64, 1)'
              : 'cubic-bezier(0.2, 0, 0, 1)',
        duration: Math.round(end * 1000),
    };
    cache.set(name, out);
    return out;
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** element.animate with a named spring; finished at once when motion is reduced. */
export function animate(
    el: Element,
    keyframes: Keyframe[],
    name: SpringName,
    opts: KeyframeAnimationOptions = {}
): Animation {
    const { easing, duration } = spring(name);
    return el.animate(keyframes, { easing, duration: reducedMotion() ? 0 : duration, fill: 'both', ...opts });
}
