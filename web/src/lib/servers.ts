// The paired servers, kept on this device only (localStorage): each one's address, name and device
// token. Nothing leaves the phone except requests to that server itself. The app lock (PIN or
// biometrics, Settings > This app) keeps someone holding the phone out of them.
// The panel build has one server, the one serving it (HERE): nothing is stored, nothing is paired.
import { computed, reactive, watch } from 'vue';
import { APP } from '@/app';
import { PANEL } from './mode';

export interface Server {
    id: string;
    /** Origin of the panel, e.g. https://admin.example.com */
    url: string;
    /** Shown in the switcher; the hostname until the server says its name */
    name: string;
    /** Device token from pairing (vpsa_…), sent as Authorization: Bearer */
    token: string;
    /** Paired on (ms) */
    added: number;
}

const KEY = `${APP.id}.servers.v1`;
const CURRENT = `${APP.id}.server`;

function read<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
        return fallback;
    }
}
function write(key: string, value: unknown) {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
    } catch {
        /* private mode: the list lasts for this visit */
    }
}

/** The panel's only server: this origin, signed in with the session cookie (lib/connection.ts) */
const HERE: Server = {
    id: 'here',
    url: '',
    name: typeof location !== 'undefined' ? location.hostname : '',
    token: '',
    added: 0,
};

export const servers = reactive<{ list: Server[]; currentId: string | null }>(
    PANEL
        ? { list: [HERE], currentId: HERE.id }
        : { list: read<Server[]>(KEY, []), currentId: read<string | null>(CURRENT, null) }
);
if (!servers.list.some((s) => s.id === servers.currentId)) servers.currentId = servers.list[0]?.id ?? null;

if (!PANEL) {
    watch(
        () => servers.list,
        (v) => write(KEY, v),
        { deep: true }
    );
    watch(
        () => servers.currentId,
        (v) => write(CURRENT, v)
    );
    // Another tab paired or removed a server
    if (typeof window !== 'undefined') {
        window.addEventListener('storage', (e) => {
            if (e.key === KEY) servers.list = read<Server[]>(KEY, []);
        });
    }
}

export const current = computed(() => servers.list.find((s) => s.id === servers.currentId) ?? null);

/** "https://admin.example.com" from what was typed ("admin.example.com", a full URL…). */
export function normalizeUrl(input: string): string {
    const s = input.trim();
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.origin;
}

export function addServer(url: string, token: string): Server {
    const existing = servers.list.find((s) => s.url === url);
    if (existing) {
        // Paired again: the new token replaces the old one (the server revoked or forgot it)
        existing.token = token;
        servers.currentId = existing.id;
        return existing;
    }
    const s: Server = {
        id: Math.random().toString(36).slice(2, 10),
        url,
        name: new URL(url).hostname,
        token,
        added: Date.now(),
    };
    servers.list.push(s);
    servers.currentId = s.id;
    return s;
}

export function selectServer(id: string) {
    if (servers.list.some((s) => s.id === id)) servers.currentId = id;
}

export function renameServer(id: string, name: string) {
    const s = servers.list.find((x) => x.id === id);
    if (s && name.trim()) s.name = name.trim().slice(0, 60);
}

export function removeServer(id: string) {
    servers.list = servers.list.filter((s) => s.id !== id);
    if (servers.currentId === id) servers.currentId = servers.list[0]?.id ?? null;
}

export function moveServer(id: string, delta: number) {
    const i = servers.list.findIndex((s) => s.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= servers.list.length) return;
    const [s] = servers.list.splice(i, 1);
    servers.list.splice(j, 0, s!);
}

/** Forgets every server and its token (forgotten PIN), and the offline copies of their data. */
export function eraseServers() {
    servers.list = [];
    servers.currentId = null;
    write(KEY, []);
    write(CURRENT, null);
    navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_PRIVATE' });
}

/** "admin.example.com" from a server's address (this origin's in the panel) */
export const hostOf = (s: Server) => (s.url ? new URL(s.url).host : location.host);

/** A server still named after its address takes its hostname, once it has said it. */
export function nameFromHost(s: Server, hostname: string) {
    if (hostname && (PANEL || s.name === new URL(s.url).hostname)) s.name = hostname;
}
