<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import Icon from '@beedywool/kit/components/Icon.vue';
import ShapeLoader from '@beedywool/kit/components/ShapeLoader.vue';
import StatusDot, { type Tone } from '@/components/StatusDot.vue';
import M3Menu, { type MenuItem } from '@beedywool/kit/components/M3Menu.vue';
import LogViewer from '@/components/LogViewer.vue';
import ScriptRunDialog from '@/components/ScriptRunDialog.vue';
import RebuildDialog from '@/components/RebuildDialog.vue';
import GroupBadge from '@/components/GroupBadge.vue';
import IconPicker from '@/components/IconPicker.vue';
import M3Dialog from '@beedywool/kit/components/M3Dialog.vue';
import M3Switch from '@beedywool/kit/components/M3Switch.vue';
import { appearance } from '@/lib/appearance';
import { groupTitle, setGroupTitle } from '@/lib/groupIcons';
import { openGroups, toggleGroup } from '@/lib/openGroups';
import { api, type Container, type ContainerStats, type Script } from '@/lib/api';
import { bytes, image } from '@/lib/vpsFormat';
import { confirm } from '@/lib/panelConfirm';
import { toast, toastError } from '@beedywool/kit/lib/ui';

const list = ref<Container[]>([]);
const stats = ref<Record<string, ContainerStats>>({});
const loading = ref(true);
const error = ref('');
const query = ref('');
const busy = ref<Record<string, boolean>>({});
const logsFor = ref<Container | null>(null);
const logsOpen = computed({ get: () => logsFor.value !== null, set: (v) => !v && (logsFor.value = null) });
const loadLogs = () => api.containerLogs(logsFor.value!.id).then((r) => r.logs);

const scripts = ref<Script[]>([]);
// Collapsed by default; open groups are remembered in this browser.
const isOpen = (name: string) => query.value.trim() !== '' || openGroups.value.has(name);
const toggle = toggleGroup;

// Renaming a group: the title is shared, the compose name stays in parentheses.
const renameFor = ref<string | null>(null);
const renameOpen = computed({ get: () => renameFor.value !== null, set: (v) => !v && (renameFor.value = null) });
const newTitle = ref('');
function startRename(project: string) {
    renameFor.value = project;
    newTitle.value = groupTitle(project);
}
async function saveTitle(title = newTitle.value.trim()) {
    const p = renameFor.value;
    if (!p) return;
    try {
        await setGroupTitle(p, title);
        renameFor.value = null;
    } catch (e) {
        toastError(e);
    }
}
const iconFor = ref<string | null>(null);
const iconOpen = computed({ get: () => iconFor.value !== null, set: (v) => !v && (iconFor.value = null) });

const rebuildFor = ref<Container | null>(null);
const rebuildOpen = ref(false);
const runFor = ref<Script | null>(null);
const runOpen = computed({ get: () => runFor.value !== null, set: (v) => !v && (runFor.value = null) });

// Groups that are panel apps link to their page.
const appIds = ref(new Set<string>());
const scriptsFor = (dir?: string) => (dir ? scripts.value.filter((s) => s.dir === dir) : []);

async function loadLinks() {
    const [s, a] = await Promise.allSettled([api.scripts(), api.apps()]);
    if (s.status === 'fulfilled') scripts.value = s.value.scripts;
    if (a.status === 'fulfilled') appIds.value = new Set(a.value.apps.map((x) => x.id));
}

// Docker keeps a restart policy per container; the panel shows one switch per group.
const policies = ref<Record<string, string>>({});
const bootBusy = ref<Record<string, boolean>>({});
const startsOnBoot = (policy?: string) => policy === 'always' || policy === 'unless-stopped';
const bootCount = (items: Container[]) => items.filter((c) => startsOnBoot(policies.value[c.id])).length;
const bootOn = (items: Container[]) => items.length > 0 && bootCount(items) === items.length;
function bootNote(items: Container[]) {
    const n = bootCount(items);
    if (n === 0) return 'No container here starts on boot.';
    if (n === items.length) return 'Every container here starts on boot.';
    return `${n} of ${items.length} containers start on boot.`;
}
async function loadPolicies() {
    const ids = list.value.map((c) => c.id);
    if (!ids.length) return;
    try {
        policies.value = (await api.containerRestartPolicies(ids)).policies;
    } catch {
        // Switch stays off; the list already reports Docker as unreachable.
    }
}
async function setBoot(name: string, items: Container[], on: boolean) {
    bootBusy.value[name] = true;
    try {
        const r = await api.setContainerRestart(
            items.map((c) => c.id),
            on
        );
        policies.value = { ...policies.value, ...r.policies };
        toast(`${groupTitle(name)}: ${on ? 'starts on boot' : 'no longer starts on boot'}`);
    } catch (e) {
        toastError(e);
    } finally {
        bootBusy.value[name] = false;
    }
}

const groups = computed(() => {
    const q = query.value.trim().toLowerCase();
    const map = new Map<string, Container[]>();
    for (const c of list.value) {
        if (
            q &&
            !c.name.toLowerCase().includes(q) &&
            !c.image.toLowerCase().includes(q) &&
            !(c.project ?? '').includes(q)
        )
            continue;
        const key = c.app || c.project || 'Standalone';
        map.set(key, [...(map.get(key) ?? []), c]);
    }
    return [...map.entries()].sort(([a], [b]) =>
        a === 'Standalone' ? 1 : b === 'Standalone' ? -1 : a.localeCompare(b)
    );
});

function tone(c: Container): Tone {
    if (c.health === 'unhealthy' || c.state === 'restarting' || c.state === 'dead') return 'bad';
    if (c.state !== 'running') return 'idle';
    return c.health === 'starting' ? 'warn' : 'ok';
}
const ports = (c: Container) =>
    c.ports
        .filter((p) => p.publicPort)
        .map((p) => `${p.ip && p.ip !== '0.0.0.0' && p.ip !== '::' ? p.ip + ':' : ''}${p.publicPort}→${p.privatePort}`)
        .join(', ');

async function load() {
    try {
        list.value = (await api.containers()).containers;
        error.value = '';
        await loadPolicies();
    } catch (e) {
        error.value = e instanceof Error ? e.message : String(e);
    } finally {
        loading.value = false;
    }
}
async function loadStats() {
    try {
        const s = await api.containerStats();
        stats.value = Object.fromEntries(s.stats.map((x) => [x.id, x]));
    } catch {
        // stats are optional
    }
}

// One line under the group's name: what runs and what doesn't
function summary(items: Container[]) {
    const up = items.filter((c) => c.state === 'running').length;
    const down = items.length - up;
    if (!down) return `${up} running`;
    return up ? `${up} running · ${down} stopped` : `${down} stopped`;
}
// Every action but the main one (start or restart) lives in the row's menu
function menuFor(c: Container): MenuItem[] {
    const items: MenuItem[] = [{ label: 'Logs', icon: 'logs', run: () => (logsFor.value = c) }];
    if (c.state === 'running')
        items.push({ label: 'Stop', icon: 'stop', disabled: !!busy.value[c.id], run: () => void act(c, 'stop') });
    if (c.service)
        items.push({
            label: 'Rebuild',
            icon: 'wrench',
            run: () => ((rebuildFor.value = c), (rebuildOpen.value = true)),
        });
    return items;
}

async function act(c: Container, action: 'start' | 'stop' | 'restart') {
    if (action === 'stop') {
        const ok = await confirm({
            title: `Stop ${c.name}?`,
            body: 'Its restart policy may start it again at the next reboot.',
            action: 'Stop',
            danger: true,
        });
        if (!ok) return;
    }
    busy.value[c.id] = true;
    try {
        await api.containerAction(c.id, action);
        toast(`${c.name}: ${action} done`);
        await load();
    } catch (e) {
        toastError(e);
    } finally {
        busy.value[c.id] = false;
    }
}

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(async () => {
    await load();
    loadStats();
    loadLinks();
    timer = setInterval(() => (load(), loadStats()), 15000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
    <div class="page">
        <div class="page-title">
            <h1>Containers</h1>
            <label class="field search">
                <Icon name="search" :size="20" />
                <input
                    v-model="query"
                    placeholder="Search containers, images, projects"
                    aria-label="Search containers"
                />
            </label>
        </div>

        <div v-if="loading" class="loading-block"><ShapeLoader label="Loading containers" /></div>
        <section v-else-if="error" class="card">
            <h2>Docker is not reachable</h2>
            <p class="muted">{{ error }}. Check that Docker runs and that the vps-admin user is in the docker group.</p>
        </section>
        <p v-else-if="!groups.length" class="muted">No container.</p>

        <section
            v-for="([name, items], gi) in groups"
            :key="name"
            class="card group rise-in"
            :class="{ open: isOpen(name) }"
        >
            <button
                type="button"
                class="ghead st"
                :aria-expanded="isOpen(name)"
                :aria-controls="`grp-${gi}`"
                @click="toggle(name)"
            >
                <GroupBadge :project="name" :index="gi" />
                <span class="gtitle">
                    <span class="gname ellipsis">{{ groupTitle(name) }}</span>
                    <span class="muted small ellipsis">{{ summary(items) }}</span>
                </span>
                <Icon name="chevron" :size="22" class="chev" />
            </button>
            <div :id="`grp-${gi}`" class="gbody" :inert="!isOpen(name)">
                <div class="ginner">
                    <p v-if="items[0]?.workDir || appearance.groupTitles?.[name]" class="gpath muted small">
                        <template v-if="appearance.groupTitles?.[name]"
                            >Compose project {{ name }}<template v-if="items[0]?.workDir"> · </template></template
                        >
                        <code v-if="items[0]?.workDir" class="plain">{{ items[0].workDir }}</code>
                    </p>
                    <div
                        v-if="name !== 'Standalone' || scriptsFor(items[0]?.workDir).length"
                        class="links"
                        data-hscroll
                    >
                        <RouterLink v-if="appIds.has(name)" :to="`/apps/${name}`" class="btn btn-tonal st"
                            ><Icon name="apps" :size="18" /> Open app</RouterLink
                        >
                        <button
                            v-for="sc in scriptsFor(items[0]?.workDir)"
                            :key="sc.name"
                            class="btn btn-tonal st"
                            type="button"
                            @click="runFor = sc"
                        >
                            <Icon name="terminal" :size="18" /> {{ sc.title || sc.name
                            }}<span v-if="sc.running" class="dotr" />
                        </button>
                        <template v-if="name !== 'Standalone'">
                            <button type="button" class="btn btn-tonal st" @click="startRename(name)">
                                <Icon name="edit" :size="18" /> Rename
                            </button>
                            <button type="button" class="btn btn-tonal st" @click="iconFor = name">
                                <Icon name="palette" :size="18" /> Icon
                            </button>
                        </template>
                    </div>
                    <div v-for="c in items" :key="c.id" class="row rise-in">
                        <StatusDot :tone="tone(c)" :label="c.health ?? c.state" />
                        <div class="grow">
                            <div class="name ellipsis">
                                {{ c.name
                                }}<span
                                    v-if="c.exposed"
                                    v-tip="'Docker bypasses ufw for ports published on every interface'"
                                    class="chip chip-outline pub"
                                    >public</span
                                >
                            </div>
                            <div class="meta muted small ellipsis">
                                <template v-if="stats[c.id]"
                                    >{{ stats[c.id]!.cpu.toFixed(1) }}% CPU ·
                                    {{ bytes(stats[c.id]!.memUsed) }} · </template
                                >{{ image(c.image) }}<template v-if="ports(c)"> · {{ ports(c) }}</template>
                            </div>
                            <div v-if="!stats[c.id]" class="meta muted small ellipsis">{{ c.status }}</div>
                        </div>
                        <button
                            v-if="c.state !== 'running'"
                            v-tip="'Start'"
                            class="icon-btn st"
                            type="button"
                            :aria-label="`Start ${c.name}`"
                            :disabled="busy[c.id]"
                            @click="act(c, 'start')"
                        >
                            <Icon name="play" :size="20" />
                        </button>
                        <button
                            v-else
                            v-tip="'Restart'"
                            class="icon-btn st"
                            type="button"
                            :aria-label="`Restart ${c.name}`"
                            :disabled="busy[c.id]"
                            @click="act(c, 'restart')"
                        >
                            <Icon name="restart" :size="20" />
                        </button>
                        <M3Menu :items="menuFor(c)" :label="`More actions for ${c.name}`" />
                    </div>
                    <div class="row boot">
                        <div class="grow">
                            <div>Start on boot</div>
                            <div class="muted small">
                                {{ bootNote(items) }} A redeploy can put the compose file's policy back.
                            </div>
                        </div>
                        <M3Switch
                            :model-value="bootOn(items)"
                            :label="`Start ${groupTitle(name)} on boot`"
                            :disabled="!!bootBusy[name]"
                            @update:model-value="setBoot(name, items, $event)"
                        />
                    </div>
                </div>
            </div>
        </section>

        <M3Dialog v-model="renameOpen" title="Rename the group">
            <p class="muted small" style="margin: 0">
                Everyone sees this name, on the panel and in the app. Compose keeps <code>{{ renameFor }}</code>.
            </p>
            <form @submit.prevent="saveTitle()">
                <label class="tf"
                    ><span class="lbl">Name shown</span
                    ><input v-model="newTitle" :placeholder="renameFor ?? ''" maxlength="60"
                /></label>
            </form>
            <template #actions>
                <button
                    v-if="renameFor && appearance.groupTitles?.[renameFor]"
                    class="btn btn-text st"
                    type="button"
                    @click="saveTitle('')"
                >
                    Reset
                </button>
                <button class="btn btn-text st" type="button" @click="renameOpen = false">Cancel</button>
                <button class="btn btn-filled st" type="button" @click="saveTitle()">Save</button>
            </template>
        </M3Dialog>
        <IconPicker v-if="iconFor" v-model="iconOpen" :project="iconFor" />
        <RebuildDialog v-if="rebuildFor" v-model="rebuildOpen" :container="rebuildFor" @done="load" />
        <ScriptRunDialog v-model="runOpen" :script="runFor" @done="loadLinks" />
        <LogViewer v-if="logsFor" v-model="logsOpen" :title="`${logsFor.name} logs`" :load="loadLogs" />
    </div>
</template>

<style scoped>
.search {
    width: min(380px, 100%);
}
.group {
    padding: 8px;
}
/* The whole header opens the group */
.ghead {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 64px;
    padding: 8px 12px;
    border: none;
    border-radius: 20px;
    background: none;
    color: inherit;
    text-align: left;
}
.gtitle {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
}
.gname {
    font-size: 18px;
    font-weight: 500;
}
.chev {
    flex-shrink: 0;
    color: var(--on-sv);
    transition: rotate 0.25s var(--ease);
}
.group.open .chev {
    rotate: 180deg;
}
/* Animates to the content height without measuring it */
.gbody {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.3s var(--ease-decel);
}
.group.open .gbody {
    grid-template-rows: 1fr;
}
.ginner {
    overflow: hidden;
    min-height: 0;
    padding: 0 12px;
}
.gpath {
    margin: 0 0 10px;
    overflow-wrap: anywhere;
}
/* Group actions: one sideways row of tonal chips, never wrapping */
.links .btn {
    flex: none;
}
.links {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    scrollbar-width: none;
    margin: 0 -12px 6px;
    padding: 2px 12px 10px;
}
.links::-webkit-scrollbar {
    display: none;
}
.dotr {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--warn);
}
.row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 64px;
    padding: 10px 0;
    border-top: 1px solid var(--sch);
}
.row .grow {
    flex: 1;
    min-width: 0;
}
.name {
    font-size: 16px;
    font-weight: 500;
}
.pub {
    margin-left: 8px;
    vertical-align: 2px;
}
.row.boot {
    gap: 16px;
}
.row.boot .muted {
    margin-top: 2px;
}
</style>
