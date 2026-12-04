<script setup lang="ts">
import { useRouter } from 'vue-router';
import { computed, onMounted, ref } from 'vue';
import { phone } from '@/lib/media';
import M3Menu, { type MenuItem } from '@beedywool/kit/components/M3Menu.vue';
import Icon from '@beedywool/kit/components/Icon.vue';
import ShapeLoader from '@beedywool/kit/components/ShapeLoader.vue';
import { api, type ProxyReport, type ProxySite } from '@/lib/api';
import { confirm } from '@/lib/panelConfirm';
import { toast, toastError } from '@beedywool/kit/lib/ui';

const rep = ref<ProxyReport | null>(null);
const loading = ref(true);
const query = ref('');

const router = useRouter();
const sites = computed(() => rep.value?.sites ?? []);
const engine = computed(() => (rep.value?.engine === 'caddy' ? 'Caddy' : rep.value?.engine === 'nginx' ? 'nginx' : ''));
// Names, not rows: a name served by two sites is still one domain.
const domains = computed(() => new Set(sites.value.flatMap((s) => s.domains)).size);

const shown = computed(() => {
    const q = query.value.trim().toLowerCase();
    if (!q) return sites.value;
    return sites.value.filter(
        (s) =>
            s.domains.some((d) => d.toLowerCase().includes(q)) ||
            s.target.toLowerCase().includes(q) ||
            s.file.toLowerCase().includes(q)
    );
});

// Two sites on the same name make a deploy fail with "domain already used".
const shared = computed(() => {
    const seen = new Map<string, number>();
    for (const s of sites.value) for (const d of s.domains) seen.set(d, (seen.get(d) ?? 0) + 1);
    return new Set([...seen].filter(([, n]) => n > 1).map(([d]) => d));
});

const url = (s: ProxySite) => `${s.scheme}://${s.domains[0]}`;
const key = (s: ProxySite) => `${s.file}|${s.domains[0]}`;
// Must match siteKey in internal/api/proxy.go.
const siteKey = (s: ProxySite) => (s.id ? `app:${s.id}` : `file:${s.file}|${s.domains[0] ?? ''}`);

const busy = ref('');
const dragFrom = ref<number | null>(null);
const dragTo = ref<number | null>(null);
// A filtered list would reorder the wrong rows: no dragging while searching.
const canDrag = computed(() => !query.value.trim());

// App URLs are paused through the app. Other sites are paused in their file: a snippet
// is moved aside, a shared Caddyfile block is commented out.
// Every action of a site, named, in its menu (Move up and down where dragging can't work)
function menuFor(s: ProxySite, i: number): MenuItem[] {
    const name = s.domains[0] ?? s.file;
    const items: MenuItem[] = [];
    if (!s.paused && s.domains.length)
        items.push({
            label: 'Open the site',
            icon: 'external',
            run: () => void window.open(url(s), '_blank', 'noopener'),
        });
    if (s.id) items.push({ label: `Open app ${s.id}`, icon: 'apps', run: () => void router.push(`/apps/${s.id}`) });
    items.push({
        label: s.paused ? 'Turn back on' : 'Pause',
        icon: s.paused ? 'play' : 'pause',
        disabled: busy.value === siteKey(s),
        run: () => void togglePause(s),
    });
    if (engine.value === 'nginx' && s.scheme === 'http' && !s.paused && s.domains.length)
        items.push({
            label: 'Add HTTPS with certbot',
            icon: 'lock',
            disabled: busy.value === siteKey(s),
            run: () => void addHTTPS(s),
        });
    if (canDrag.value) {
        items.push({ label: 'Move up', icon: 'chevronUp', disabled: i === 0, run: () => void move(i, -1) });
        items.push({
            label: 'Move down',
            icon: 'chevron',
            disabled: i === shown.value.length - 1,
            run: () => void move(i, 1),
        });
    }
    items.push({
        label: `Delete ${name}`,
        icon: 'trash',
        danger: true,
        disabled: busy.value === siteKey(s),
        run: () => void removeSite(s),
    });
    return items;
}
// The file, relative to the proxy's folder: "conf.d/lock.caddy"
const relFile = (s: ProxySite) =>
    rep.value?.root && s.file.startsWith(`${rep.value.root}/`) ? s.file.slice(rep.value.root.length + 1) : s.file;

async function togglePause(s: ProxySite) {
    busy.value = siteKey(s);
    const name = s.domains[0];
    try {
        rep.value = s.id
            ? await api.proxyPause(s.id, !s.paused)
            : await api.proxySite(s.file, s.paused ? 'resume' : 'pause', s.domains[0]);
        toast(s.paused ? `${name} is back on` : `${name} paused${s.id ? ', the app keeps running' : ''}`);
    } catch (e) {
        toastError(e);
    } finally {
        busy.value = '';
    }
}

// nginx only; Caddy handles certificates itself.
async function addHTTPS(s: ProxySite) {
    const domain = s.domains[0];
    if (!domain) return;
    const ok = await confirm({
        title: `Get a certificate for ${domain}?`,
        body: `certbot asks Let's Encrypt for ${domain} and installs the certificate in this nginx site. The domain's DNS must point here and port 80 must be open.`,
        action: 'Add HTTPS',
    });
    if (!ok) return;
    busy.value = siteKey(s);
    try {
        rep.value = await api.proxySite(s.file, 'https', domain);
        toast(`HTTPS set up for ${domain}`);
    } catch (e) {
        toastError(e);
    } finally {
        busy.value = '';
    }
}

// Removes only this site from its file, then reloads the proxy.
async function removeSite(s: ProxySite) {
    const ok = await confirm({
        title: `Delete ${s.domains[0] ?? s.file}?`,
        body: `The site is removed from ${s.file} and the proxy reloaded, so the domain stops answering. ${s.managed ? 'The app it belonged to is already gone.' : 'The panel did not write this block: it is not saved anywhere else.'} Nothing else in the file is touched.`,
        action: 'Delete',
        danger: true,
    });
    if (!ok) return;
    busy.value = siteKey(s);
    try {
        rep.value = await api.proxySite(s.file, 'delete', s.domains[0]);
        toast(`${s.domains[0] ?? s.file} removed`);
    } catch (e) {
        toastError(e);
    } finally {
        busy.value = '';
    }
}

async function saveOrder(list: ProxySite[]) {
    try {
        rep.value = await api.proxyOrder(list.map(siteKey));
    } catch (e) {
        toastError(e);
    }
}

async function move(from: number, to: number) {
    const list = [...(rep.value?.sites ?? [])];
    if (to < 0 || to >= list.length || from === to) return;
    const [item] = list.splice(from, 1);
    if (!item) return;
    list.splice(to, 0, item);
    if (rep.value) rep.value = { ...rep.value, sites: list };
    await saveOrder(list);
}

function dragStart(i: number) {
    dragFrom.value = i;
}

async function drop(i: number) {
    const from = dragFrom.value;
    dragFrom.value = dragTo.value = null;
    if (from === null) return;
    await move(from, i);
}

onMounted(async () => {
    try {
        const r = await api.proxy();
        // Normalize null lists from the server.
        r.sites = (r.sites ?? []).map((s) => ({ ...s, domains: s.domains ?? [] }));
        r.unreadable = r.unreadable ?? [];
        rep.value = r;
    } catch (e) {
        toastError(e);
    } finally {
        loading.value = false;
    }
});
</script>

<template>
    <div class="page">
        <div class="page-title">
            <h1>Proxy</h1>
            <label class="field search">
                <Icon name="search" :size="20" />
                <input v-model="query" placeholder="Search domains" aria-label="Search domains" />
            </label>
        </div>

        <div v-if="loading" class="loading-block"><ShapeLoader label="Loading domains" /></div>

        <section v-else-if="!rep?.engine" class="card">
            <h2>No reverse proxy found</h2>
            <p class="muted small">
                Neither Caddy nor nginx answers on this machine, so no domain is published. Reinstall the agent with
                <code>--proxy caddy</code> or <code>--proxy nginx</code> to serve apps on a domain.
            </p>
        </section>

        <template v-else>
            <p class="hint muted small">
                <span class="ellipsis root"
                    >{{ engine }} · {{ domains }} {{ domains === 1 ? 'domain' : 'domains' }} ·
                    <code class="plain">{{ rep.root }}</code></span
                >
                <span v-if="sites.length">Pausing removes the domain; the app keeps running.</span>
            </p>

            <section class="card list">
                <p v-if="!shown.length" class="muted empty">
                    {{ sites.length ? 'No domain matches.' : 'The proxy serves no site yet.' }}
                </p>
                <TransitionGroup name="list" tag="div" class="list-wrap">
                    <div
                        v-for="(s, i) in shown"
                        :key="key(s)"
                        class="site rise-in"
                        :class="{ paused: s.paused, over: dragTo === i && dragFrom !== null && dragFrom !== i }"
                        :draggable="canDrag && !phone"
                        @dragstart="dragStart(i)"
                        @dragover.prevent="dragTo = i"
                        @dragleave="dragTo = null"
                        @drop.prevent="drop(i)"
                        @dragend="dragFrom = dragTo = null"
                    >
                        <button
                            v-if="canDrag"
                            v-tip="'Drag, or use the up and down arrows'"
                            class="icon-btn st grip"
                            type="button"
                            :aria-label="`Reorder ${s.domains[0] ?? s.file}`"
                            @keydown.up.prevent="move(i, -1)"
                            @keydown.down.prevent="move(i, 1)"
                        >
                            <Icon name="drag" :size="20" />
                        </button>
                        <div class="grow">
                            <a v-if="!s.paused" :href="url(s)" target="_blank" rel="noopener" class="dom ellipsis">{{
                                s.domains[0]
                            }}</a>
                            <span v-else class="dom ellipsis paused-dom">{{ s.domains[0] ?? s.file }}</span>
                            <div class="muted small ellipsis">
                                {{ s.target ? `→ ${s.target}` : 'No upstream' }} ·
                                {{ s.id ? `App ${s.id}` : s.managed ? 'Left over' : 'By hand' }} ·
                                <span v-tip="s.file">{{ relFile(s) }}</span>
                            </div>
                            <div v-if="s.domains.length > 1" class="muted small ellipsis">
                                Also {{ s.domains.slice(1).join(', ') }}
                            </div>
                            <div
                                v-if="
                                    s.paused || s.vpnOnly || s.scheme === 'http' || s.domains.some((d) => shared.has(d))
                                "
                                class="flags"
                            >
                                <span v-if="s.paused" class="chip chip-outline warn">Paused</span>
                                <span v-if="s.vpnOnly" class="chip chip-outline">VPN only</span>
                                <span v-if="s.scheme === 'http'" class="chip chip-outline warn">No HTTPS</span>
                                <span
                                    v-if="s.domains.some((d) => shared.has(d))"
                                    v-tip="
                                        'Another site in this list answers the same name: a deploy on either would fail on a domain already used'
                                    "
                                    class="chip chip-outline warn"
                                    >Also elsewhere</span
                                >
                            </div>
                        </div>
                        <M3Menu :items="menuFor(s, i)" :label="`Actions for ${s.domains[0] ?? s.file}`" />
                    </div>
                </TransitionGroup>
            </section>

            <section v-if="rep.unreadable.length" class="card">
                <h2>Some files could not be read</h2>
                <p class="muted small">Files the agent can’t read are left out.</p>
                <code v-for="f in rep.unreadable" :key="f" class="muted small line">{{ f }}</code>
            </section>
        </template>
    </div>
</template>

<style scoped>
.search {
    width: min(380px, 100%);
}
.hint {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
}
.root code {
    font-size: 12px;
}
.list {
    padding: 6px 8px 6px 12px;
}
.empty {
    margin: 14px 8px;
}
/* One site: handle, domain and its summary, flags, menu */
.site {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 72px;
    padding: 10px 0;
    border-radius: 14px;
    transition: background 0.2s var(--ease);
}
.list-wrap > .site + .site {
    border-top: 1px solid var(--sch);
}
.site .grow {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}
.dom {
    font-size: 16px;
    font-weight: 500;
    color: var(--primary);
    text-decoration: none;
}
.dom:hover {
    text-decoration: underline;
}
.paused-dom,
.paused-dom:hover {
    color: var(--on-sv);
    text-decoration: line-through;
}
.flags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 4px;
}
.warn {
    color: var(--warn);
    border-color: currentColor;
}
.line {
    display: block;
    overflow-wrap: anywhere;
}
.site.paused .grow {
    opacity: 0.7;
}
.site.over {
    background: var(--sch);
}
.grip {
    cursor: grab;
}
/* Touch screens reorder from the menu (Move up, Move down) */
@media (max-width: 760px) {
    .grip {
        display: none;
    }
    .list {
        padding-left: 16px;
    }
}
</style>
