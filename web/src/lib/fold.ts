// Écran pliable à moitié ouvert (posture « livre », charnière verticale) : le navigateur expose
// deux segments (Viewport Segments API, Chrome sur Android). Les pages s'en servent pour placer
// le formulaire d'un côté et les résultats de l'autre, sans rien poser sur la charnière.
import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

export interface Seg {
    x: number;
    width: number;
}
type ViewportWithSegments = { segments?: { x: number; width: number }[] | null };

function read(): [Seg, Seg] | null {
    const segs = (window as unknown as { viewport?: ViewportWithSegments }).viewport?.segments;
    if (!segs || segs.length !== 2) return null;
    const [a, b] = segs as [Seg, Seg];
    // Deux segments côte à côte seulement (posture « livre ») ; « table » (un au-dessus de l'autre) : rien
    return b.x > a.x
        ? [
              { x: a.x, width: a.width },
              { x: b.x, width: b.width },
          ]
        : null;
}

// Segments gauche et droit, à jour quand l'appareil se plie ou se déplie (null : un seul écran)
export function useBookPosture(): Ref<[Seg, Seg] | null> {
    const segs = ref<[Seg, Seg] | null>(null);
    const update = () => (segs.value = read());
    onMounted(() => {
        update();
        window.addEventListener('resize', update);
    });
    onBeforeUnmount(() => window.removeEventListener('resize', update));
    return segs;
}

/** Style of a split page: left pane up to the hinge, the gap over it. */
export function splitStyle(segs: [Seg, Seg] | null, page: HTMLElement | undefined): Record<string, string> | undefined {
    if (!segs || !page) return undefined;
    const left = page.getBoundingClientRect().left;
    const hingeEnd = segs[0].x + segs[0].width;
    return { '--pane-l': `${Math.max(240, hingeEnd - left - 16)}px`, '--pane-gap': `${segs[1].x - hingeEnd + 32}px` };
}
