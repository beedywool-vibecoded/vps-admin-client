// The current server's live connection, opened by App.vue while the shell shows: its system info,
// its appearance (background, group icons) and the metrics stream. It starts again whenever the
// current server changes; `live` is true once the stream has sent something (the switcher's dot).
import { ref, watch } from 'vue';
import { toastError } from '@beedywool/kit/lib/ui';
import { streamSystem } from './api';
import { loadAppearance } from './appearance';
import { loadSystem, session } from './session';
import { current } from './servers';

export const live = ref(false);

let stop: (() => void) | undefined;

async function connect() {
    stop?.();
    stop = undefined;
    live.value = false;
    Object.assign(session, { host: null, snapshot: null, version: '' });
    if (!current.value) return;
    const id = current.value.id;
    try {
        loadAppearance().catch(() => {});
        await loadSystem();
        if (current.value?.id !== id) return;
        stop = streamSystem((s) => {
            session.snapshot = s;
            live.value = true;
        });
    } catch (e) {
        toastError(e);
    }
}

/** Opens the connection and follows the current server; returns what closes it. */
export function startLive(): () => void {
    const unwatch = watch(() => current.value?.id, connect);
    void connect();
    return () => {
        unwatch();
        stop?.();
        stop = undefined;
    };
}
