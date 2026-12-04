// The server-wide background, set by an administrator and seen by everyone. The image is read like
// every request (the client's device token: an <img> can't send it) and shown from a local object URL.
import { reactive, ref, watch } from 'vue';
import { ApiError, request, serverTarget } from './api';
import { current } from './servers';

export interface Appearance {
    background: boolean;
    opacity: number;
    version: string;
    groupIcons: Record<string, string>; // compose project -> icon name
    groupTitles: Record<string, string>; // compose project -> name shown
}

export const appearance = reactive<Appearance>({
    background: false,
    opacity: 0.35,
    version: '',
    groupIcons: {},
    groupTitles: {},
});

export async function loadAppearance() {
    Object.assign(appearance, await request<Appearance>('GET', '/api/appearance'));
}

export async function setOpacity(opacity: number) {
    Object.assign(appearance, await request<Appearance>('PUT', '/api/appearance', { opacity }));
}

export async function uploadBackground(file: File) {
    const t = serverTarget('/api/appearance/background', current.value, 'PUT');
    if (!t) throw new ApiError(0, 'no_server', 'Add a server first.');
    const res = await fetch(t.url, {
        method: 'PUT',
        headers: { ...t.headers, 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
        credentials: t.credentials,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { message?: string }).message ?? 'Upload failed');
    Object.assign(appearance, data);
}

export async function removeBackground() {
    Object.assign(appearance, await request<Appearance>('DELETE', '/api/appearance/background'));
}

// The current server's background as an object URL ('' while none)
export const backgroundUrl = ref('');
let loadedFor = '';
export async function loadBackground() {
    const t = serverTarget(`/api/appearance/background?v=${appearance.version}`);
    const key = appearance.background && t ? t.url : '';
    if (key === loadedFor) return;
    loadedFor = key;
    if (backgroundUrl.value) URL.revokeObjectURL(backgroundUrl.value);
    backgroundUrl.value = '';
    if (!key || !t) return;
    try {
        const res = await fetch(t.url, { headers: t.headers, credentials: t.credentials });
        if (res.ok && loadedFor === key) backgroundUrl.value = URL.createObjectURL(await res.blob());
    } catch {
        /* no background then */
    }
}
watch(
    () => [appearance.background, appearance.version],
    () => void loadBackground()
);
