<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import M3Grow from '@/components/M3Grow.vue';
import MetricCard from '@/components/MetricCard.vue';
import M3Shape from '@/components/M3Shape.vue';
import Icon from '@/components/Icon.vue';
import StatusDot, { type Tone } from '@/components/StatusDot.vue';
import UsageChart from '@/components/UsageChart.vue';
import RebootDialog from '@/components/RebootDialog.vue';
import GroupBadge from '@/components/GroupBadge.vue';
import { appearance } from '@/lib/appearance';
import { groupTitle } from '@/lib/groupIcons';
import { openGroups, toggleGroup } from '@/lib/openGroups';
import { api, type Container, type Point, type Security, type Service, type UpdateStatus } from '@/lib/api';
import { session } from '@/lib/session';
import { barShown } from '@/lib/widgets';
import { bytes, image, pct, rate } from '@/lib/format';
import { toastError } from '@/lib/ui';
import { phone } from '@/lib/media';

const span = ref<'1h' | '24h'>('1h');
const points = ref<Point[]>([]);
const security = ref<Security | null>(null);
const update = ref<UpdateStatus | null>(null);
const containers = ref<Container[] | null>(null);
const dockerError = ref('');
const services = ref<Service[]>([]);
const rebootOpen = ref(false);
const rebootNeeded = computed(() => security.value?.checks.find((c) => c.id === 'reboot')?.status === 'warn');

const snap = computed(() => session.snapshot);
const memPct = computed(() => (snap.value?.memTotal ? (100 * snap.value.memUsed) / snap.value.memTotal : 0));
const rootDisk = computed(() => {
    const d = snap.value?.disks ?? [];
    return d.find((x) => x.mount === '/') ?? d[0];
});
const diskPct = computed(() => (rootDisk.value ? (100 * rootDisk.value.used) / rootDisk.value.total : 0));
const running = computed(() => containers.value?.filter((c) => c.state === 'running').length ?? 0);
const healthy = computed(() => containers.value?.filter((c) => c.health === 'healthy').length ?? 0);

const failedServices = computed(() => services.value.filter((s) => s.active === 'failed'));
const badContainers = computed(
    () =>
        containers.value?.filter((c) => c.health === 'unhealthy' || c.state === 'restarting' || c.state === 'dead') ??
        []
);

// The banner shows the most urgent thing to look at, if any.
const alert = computed(() => {
    if (failedServices.value.length)
        return {
            text: `${failedServices.value.length} service${failedServices.value.length > 1 ? 's' : ''} failed: ${failedServices.value.map((s) => s.name).join(', ')}`,
            to: '/services?filter=failed',
        };
    if (badContainers.value.length)
        return {
            text: `Container trouble: ${badContainers.value.map((c) => `${c.name} (${c.health ?? c.state})`).join(', ')}`,
            to: '/containers',
        };
    const fail = security.value?.checks.find((c) => c.status === 'fail');
    if (fail) return { text: `${fail.title}: ${fail.detail}`, to: '/security' };
    return null;
});

const toFix = computed(() => security.value?.checks.filter((c) => c.status === 'warn' || c.status === 'fail') ?? []);
const securityItems = computed(() => {
    const order = { fail: 0, warn: 1, ok: 2, unknown: 3 };
    const all = [...(security.value?.checks ?? [])].sort((a, b) => order[a.status] - order[b.status]);
    // A phone shows what needs attention; the Security page has the rest
    return phone.value ? all.filter((c) => c.status === 'fail' || c.status === 'warn').slice(0, 4) : all.slice(0, 8);
});
const packages = computed(() => security.value?.checks.find((c) => c.id === 'updates'));

interface Group {
    name: string;
    items: Container[];
}
// One line under a group's name: what runs and what doesn't
function summary(items: Container[]) {
    const up = items.filter((c) => c.state === 'running').length;
    const down = items.length - up;
    if (!down) return `${up} running`;
    return up ? `${up} running · ${down} stopped` : `${down} stopped`;
}

const groups = computed<Group[]>(() => {
    const map = new Map<string, Container[]>();
    for (const c of containers.value ?? []) {
        const key = c.app || c.project || 'Standalone';
        map.set(key, [...(map.get(key) ?? []), c]);
    }
    return [...map.entries()]
        .map(([name, items]) => ({ name, items }))
        .sort((a, b) => (a.name === 'Standalone' ? 1 : b.name === 'Standalone' ? -1 : a.name.localeCompare(b.name)));
});

function tone(c: Container): Tone {
    if (c.health === 'unhealthy' || c.state === 'restarting' || c.state === 'dead') return 'bad';
    if (c.state !== 'running') return 'idle';
    return c.health === 'starting' ? 'warn' : 'ok';
}
function groupTone(g: Group): Tone {
    const t = g.items.map(tone);
    return t.includes('bad') ? 'bad' : t.includes('warn') ? 'warn' : t.every((x) => x === 'idle') ? 'idle' : 'ok';
}

async function loadHistory() {
    try {
        points.value = (await api.history(span.value)).points;
    } catch (e) {
        toastError(e);
    }
}

async function load() {
    const results = await Promise.allSettled([
        api.security().then((s) => (security.value = s)),
        api.update().then((u) => (update.value = u)),
        api.services().then((s) => (services.value = s.services)),
        api.containers().then((c) => (containers.value = c.containers)),
    ]);
    const docker = results[3];
    dockerError.value = docker.status === 'rejected' ? String((docker.reason as Error).message) : '';
}

watch(span, loadHistory);
// New samples arrive with every snapshot; append them to the 1h view.
watch(
    () => session.snapshot?.time,
    () => {
        const s = session.snapshot;
        if (!s || span.value !== '1h') return;
        const t = Math.floor(new Date(s.time).getTime() / 1000);
        const lastT = points.value[points.value.length - 1]?.t ?? 0;
        if (t <= lastT) return;
        points.value = [
            ...points.value.slice(-719),
            {
                t,
                cpu: s.cpu,
                mem: s.memTotal ? (100 * s.memUsed) / s.memTotal : 0,
                rx: s.netRx,
                tx: s.netTx,
                load: s.load[0],
            },
        ];
    }
);

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
    loadHistory();
    load();
    timer = setInterval(load, 30000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
    <div class="page">
        <M3Grow>
            <div v-if="alert" class="banner" role="status">
                <Icon name="alert" :size="24" />
                <span class="btext">{{ alert.text }}</span>
                <RouterLink :to="alert.to" class="btn st banner-btn">View</RouterLink>
            </div>
        </M3Grow>

        <!-- The widget bar shows these while it is open -->
        <section v-if="!barShown" class="metrics" aria-label="Resources">
            <MetricCard
                :compact="phone"
                :label="`CPU · ${session.host?.cores ?? '?'} cores`"
                :value="snap ? pct(snap.cpu) : '…'"
                :percent="snap?.cpu ?? 0"
                :sub="snap ? `Load ${snap.load.map((l) => l.toFixed(2)).join(' · ')}` : ''"
                shape="cookie"
                tint="var(--pc)"
            />
            <MetricCard
                :compact="phone"
                label="Memory"
                :value="snap ? pct(memPct) : '…'"
                :percent="memPct"
                :sub="snap ? `${bytes(snap.memUsed)} of ${bytes(snap.memTotal)}` : ''"
                shape="clover"
                tint="var(--secc)"
            />
            <MetricCard
                :compact="phone"
                :label="`Disk ${rootDisk?.mount ?? ''}`"
                :value="rootDisk ? pct(diskPct) : '…'"
                :percent="diskPct"
                :sub="rootDisk ? `${bytes(rootDisk.used)} of ${bytes(rootDisk.total)}` : ''"
                shape="sunny"
                tint="var(--tc)"
            />
            <MetricCard
                :compact="phone"
                label="Containers"
                :value="containers ? String(running) : dockerError ? 'n/a' : '…'"
                :percent="containers?.length ? (100 * running) / containers.length : 0"
                :sub="dockerError ? 'Docker not reachable' : `${running} running · ${healthy} healthy`"
                shape="flower"
                tint="var(--pc)"
            />
        </section>

        <section class="card">
            <div class="card-head">
                <h2>Usage</h2>
                <span v-if="snap" class="chip chip-outline net"
                    >Network ↓ {{ rate(snap.netRx) }} · ↑ {{ rate(snap.netTx) }}</span
                >
                <div class="segmented" role="radiogroup" aria-label="Time range">
                    <button
                        v-for="s in ['1h', '24h'] as const"
                        :key="s"
                        type="button"
                        role="radio"
                        class="st"
                        :aria-checked="span === s"
                        :class="{ on: span === s }"
                        @click="span = s"
                    >
                        <Icon v-if="span === s" name="check" :size="18" />
                        {{ s === '1h' ? 'Last hour' : 'Last day' }}
                    </button>
                </div>
            </div>
            <UsageChart :points="points" :span="span" />
            <p v-if="snap" class="net-phone muted small">Network ↓ {{ rate(snap.netRx) }} · ↑ {{ rate(snap.netTx) }}</p>
        </section>

        <section class="two">
            <div class="card stack">
                <div class="sec-head">
                    <div class="score">
                        <M3Shape kind="sunny" :size="84" fill="var(--tc)" />
                        <span>{{ security ? Math.round(security.score / 10) : '…' }}/10</span>
                    </div>
                    <div class="grow">
                        <h2>Security</h2>
                        <span class="muted small">{{
                            security
                                ? toFix.length
                                    ? `${toFix.length} point${toFix.length > 1 ? 's' : ''} to fix`
                                    : 'Nothing to fix'
                                : 'Checking…'
                        }}</span>
                    </div>
                    <RouterLink to="/security" class="btn btn-filled st">Details</RouterLink>
                </div>
                <ul class="checks">
                    <li v-for="c in securityItems" :key="c.id" :class="c.status">
                        <span class="mark" :class="c.status">{{
                            c.status === 'ok' ? '✓' : c.status === 'unknown' ? '?' : '!'
                        }}</span>
                        <span class="ellipsis">{{ c.title }}</span>
                    </li>
                </ul>
            </div>

            <div class="card stack">
                <div class="card-head" style="margin: 0">
                    <h2>Updates</h2>
                    <span v-if="update" class="chip"
                        >Auto-update {{ update.auto ? 'on' : 'off'
                        }}{{ update.prerelease ? ' · pre-releases' : '' }}</span
                    >
                </div>
                <div class="tile">
                    <M3Shape kind="cookie" :size="40" fill="var(--pc)" />
                    <div class="grow">
                        <div class="tile-title">VPS Admin agent {{ update?.current ?? session.version }}</div>
                        <div class="muted small">
                            {{
                                update?.available
                                    ? `${update.latest?.tag} is available`
                                    : update?.error
                                      ? `Update check failed: ${update.error}`
                                      : update?.checkedAt
                                        ? 'Up to date, signed builds only'
                                        : 'Not checked yet'
                            }}
                        </div>
                    </div>
                    <RouterLink to="/updates" class="btn st" :class="update?.available ? 'btn-filled' : 'btn-tonal'">
                        {{ update?.available ? 'Install' : 'Open' }}
                    </RouterLink>
                </div>
                <div class="tile">
                    <M3Shape kind="clover" :size="40" fill="var(--tc)" />
                    <div class="grow">
                        <div class="tile-title">System packages</div>
                        <div class="muted small">
                            {{ packages?.detail ?? 'Checking…'
                            }}<template v-if="rebootNeeded"> · a reboot is waiting</template>
                        </div>
                    </div>
                    <button v-if="rebootNeeded" class="btn btn-tonal st" type="button" @click="rebootOpen = true">
                        Restart
                    </button>
                </div>
            </div>
        </section>

        <section v-if="failedServices.length" class="card">
            <div class="card-head">
                <M3Shape kind="clover" :size="28" fill="var(--ec)" />
                <h2>Failed services</h2>
                <RouterLink to="/services?filter=failed" class="btn btn-text st">Open</RouterLink>
            </div>
            <div v-for="s in failedServices" :key="s.name" class="row">
                <StatusDot tone="bad" label="Failed" />
                <div class="grow">
                    <div class="name">{{ s.name }}</div>
                    <div class="muted small ellipsis">{{ s.description }}</div>
                </div>
            </div>
        </section>

        <section
            v-for="(g, gi) in groups"
            :key="g.name"
            class="card group rise-in"
            :class="{ open: openGroups.has(g.name) }"
            :aria-label="groupTitle(g.name)"
        >
            <button
                type="button"
                class="ghead st"
                :aria-expanded="openGroups.has(g.name)"
                :aria-controls="`ov-grp-${gi}`"
                @click="toggleGroup(g.name)"
            >
                <GroupBadge :project="g.name" :index="gi" />
                <span class="gtitle">
                    <span class="gname ellipsis">{{ groupTitle(g.name) }}</span>
                    <span class="muted small ellipsis">{{ summary(g.items) }}</span>
                </span>
                <Icon name="chevron" :size="22" class="chev" />
            </button>
            <div :id="`ov-grp-${gi}`" class="gbody" :inert="!openGroups.has(g.name)">
                <div class="ginner">
                    <div v-for="c in g.items" :key="c.id" class="row">
                        <StatusDot :tone="tone(c)" :label="c.health ?? c.state" />
                        <div class="grow">
                            <div class="name ellipsis">
                                {{ c.name
                                }}<span
                                    v-if="c.exposed"
                                    v-tip="'Published on every interface'"
                                    class="chip chip-outline pub"
                                    >public</span
                                >
                            </div>
                            <div class="muted small ellipsis">{{ c.status }} · {{ image(c.image) }}</div>
                        </div>
                    </div>
                    <RouterLink
                        :to="g.items.some((c) => c.app) ? `/apps/${g.name}` : '/containers'"
                        class="btn btn-tonal st manage"
                    >
                        {{ g.items.some((c) => c.app) ? 'Open app' : 'Manage' }}
                    </RouterLink>
                </div>
            </div>
        </section>

        <p v-if="dockerError" class="muted small">Docker: {{ dockerError }}</p>
        <RebootDialog v-model="rebootOpen" />
    </div>
</template>

<style scoped>
.group {
    padding: 8px;
}
/* The whole header opens the group, as on the Containers page */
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
.pub {
    margin-left: 8px;
    vertical-align: 2px;
}
.manage {
    margin: 4px 0 8px;
}
.net-phone {
    display: none;
    margin: 8px 0 0;
}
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
}
.ginner {
    padding: 0 12px;
}
.ginner > :first-child {
    margin-top: 12px;
}
.path {
    font-size: 12px;
    font-weight: 400;
    color: var(--on-sv);
    word-break: break-all;
}
.banner {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 12px 12px 18px;
    border-radius: 20px;
    background: var(--ec);
    color: var(--on-ec);
}
.btext {
    flex: 1;
    min-width: 0;
}
.banner-btn {
    flex: none;
    background: var(--error);
    color: var(--on-error);
}
.metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 12px;
}
.two {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr));
    gap: 12px;
}
.stack {
    display: flex;
    flex-direction: column;
    gap: 14px;
}
.sec-head {
    display: flex;
    align-items: center;
    gap: 16px;
}
.sec-head h2 {
    font-size: 22px;
}
.score {
    position: relative;
    width: 84px;
    height: 84px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
}
.score svg {
    position: absolute;
    inset: 0;
}
.score span {
    position: relative;
    font-size: 24px;
    font-weight: 600;
    color: var(--on-tc);
}
.checks {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 8px;
}
.checks li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 14px;
    background: var(--sch);
    font-size: 14px;
    min-width: 0;
}
.mark {
    width: 22px;
    height: 22px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    font-size: 13px;
    font-weight: 700;
}
.mark.ok {
    background: var(--ok);
    color: var(--on-ok);
}
.mark.warn {
    background: var(--warn);
    color: var(--on-warn);
}
.mark.fail {
    background: var(--bad);
    color: var(--on-bad);
}
.mark.unknown {
    background: var(--schh);
    color: var(--on-sv);
}
.tile {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 16px;
    border-radius: 18px;
    background: var(--sch);
}
.tile-title,
.name {
    font-size: 16px;
    font-weight: 500;
}
.status {
    width: 160px;
    text-align: right;
}
@media (max-width: 760px) {
    .metrics {
        grid-template-columns: 1fr 1fr;
        gap: 12px;
    }
    .net {
        display: none;
    }
    .net-phone {
        display: block;
    }
}
</style>
