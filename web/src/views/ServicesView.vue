<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import Icon from '@beedywool/kit/components/Icon.vue';
import M3Menu, { type MenuItem } from '@beedywool/kit/components/M3Menu.vue';
import SkeletonBlock from '@beedywool/kit/components/SkeletonBlock.vue';
import StatusDot, { type Tone } from '@/components/StatusDot.vue';
import LogViewer from '@/components/LogViewer.vue';
import { api, type Service } from '@/lib/api';
import { confirm } from '@/lib/panelConfirm';
import { toast, toastError } from '@beedywool/kit/lib/ui';
import { useLoadState } from '@beedywool/kit/lib/loadState';

type Filter = 'all' | 'running' | 'failed' | 'inactive';
const route = useRoute();
const list = ref<Service[]>([]);
const loading = ref(true);
const query = ref('');
const filter = ref<Filter>(
    (['all', 'running', 'failed', 'inactive'] as const).find((f) => f === route.query.filter) ?? 'running'
);
const busy = ref<Record<string, boolean>>({});
const logsFor = ref<Service | null>(null);
const logsOpen = computed({ get: () => logsFor.value !== null, set: (v) => !v && (logsFor.value = null) });
const loadLogs = () => api.serviceLogs(logsFor.value!.name).then((r) => r.logs);

const matches = (s: Service, f: Filter) =>
    f === 'all' ||
    (f === 'running' && s.active === 'active') ||
    (f === 'failed' && s.active === 'failed') ||
    (f === 'inactive' && s.active === 'inactive');
const counts = computed(() =>
    Object.fromEntries(
        (['all', 'running', 'failed', 'inactive'] as const).map((f) => [
            f,
            list.value.filter((s) => matches(s, f)).length,
        ])
    )
);
const shown = computed(() => {
    const q = query.value.trim().toLowerCase();
    return list.value.filter(
        (s) =>
            matches(s, filter.value) &&
            (!q || s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q))
    );
});

function tone(s: Service): Tone {
    if (s.active === 'failed') return 'bad';
    if (s.active === 'activating' || s.active === 'deactivating' || s.active === 'reloading') return 'warn';
    return s.active === 'active' ? 'ok' : 'idle';
}

async function load() {
    try {
        list.value = (await api.services()).services;
    } catch (e) {
        toastError(e);
    } finally {
        loading.value = false;
    }
}

// Stop and logs go in the row's menu: one main action stays visible
function menuFor(s: Service): MenuItem[] {
    return [
        { label: 'Logs', icon: 'logs', run: () => (logsFor.value = s) },
        {
            label: 'Stop',
            icon: 'stop',
            disabled: !!busy.value[s.name] || s.active !== 'active',
            run: () => void act(s, 'stop'),
        },
    ];
}

async function act(s: Service, action: 'start' | 'stop' | 'restart') {
    if (action !== 'start') {
        const ok = await confirm({
            title: `${action === 'stop' ? 'Stop' : 'Restart'} ${s.name}?`,
            body:
                action === 'stop'
                    ? 'It stays stopped until you start it again, or until the next boot if it is enabled.'
                    : 'It will be unavailable for a moment.',
            action: action === 'stop' ? 'Stop' : 'Restart',
            danger: action === 'stop',
        });
        if (!ok) return;
    }
    busy.value[s.name] = true;
    try {
        await api.serviceAction(s.name, action);
        toast(`${s.name}: ${action} done`);
        await load();
    } catch (e) {
        toastError(e);
    } finally {
        busy.value[s.name] = false;
    }
}

onMounted(load);
// The skeleton only on the first load, when slow (the kit's load timing: design.md §11)
const { content: loaded } = useLoadState(() => !loading.value);
</script>

<template>
    <div class="page">
        <div class="page-title">
            <h1>Services</h1>
            <span v-if="!loading" class="muted"
                >{{ counts.running }} running<template v-if="counts.failed">
                    · <b class="bad">{{ counts.failed }} failed</b></template
                ></span
            >
            <label class="field search">
                <Icon name="search" :size="20" />
                <input v-model="query" placeholder="Search services" aria-label="Search services" />
            </label>
        </div>

        <div class="segmented" role="radiogroup" aria-label="Filter services">
            <button
                v-for="f in ['running', 'failed', 'inactive', 'all'] as const"
                :key="f"
                type="button"
                role="radio"
                class="st"
                :class="{ on: filter === f }"
                :aria-checked="filter === f"
                @click="filter = f"
            >
                <Icon v-if="filter === f" name="check" :size="18" />
                {{ f.charAt(0).toUpperCase() + f.slice(1) }}
            </button>
        </div>

        <section class="card list">
            <SkeletonBlock v-if="!loaded" kind="rows" :count="6" class="sk-list" />
            <p v-else-if="!loading && !shown.length" class="muted empty">No service matches.</p>
            <TransitionGroup name="list" tag="div" class="list-wrap">
                <div v-for="s in shown" :key="s.name" class="row rise-in">
                    <StatusDot :tone="tone(s)" :label="s.active" />
                    <div class="grow">
                        <div class="name ellipsis">{{ s.name }}</div>
                        <div class="muted small ellipsis">{{ s.description }}</div>
                        <div class="state small" :class="tone(s)">
                            {{ s.active === 'active' ? s.sub : s.active
                            }}<template v-if="s.enabled"> · {{ s.enabled }}</template>
                        </div>
                    </div>
                    <button
                        v-if="s.active !== 'active'"
                        v-tip="'Start'"
                        class="icon-btn st"
                        type="button"
                        :aria-label="`Start ${s.name}`"
                        :disabled="busy[s.name]"
                        @click="act(s, 'start')"
                    >
                        <Icon name="play" :size="20" />
                    </button>
                    <button
                        v-else
                        v-tip="'Restart'"
                        class="icon-btn st"
                        type="button"
                        :aria-label="`Restart ${s.name}`"
                        :disabled="busy[s.name]"
                        @click="act(s, 'restart')"
                    >
                        <Icon name="restart" :size="20" />
                    </button>
                    <M3Menu :items="menuFor(s)" :label="`More actions for ${s.name}`" />
                </div>
            </TransitionGroup>
        </section>

        <LogViewer v-if="logsFor" v-model="logsOpen" :title="`${logsFor.name} logs`" :load="loadLogs" />
    </div>
</template>

<style scoped>
/* Skeleton rows as tall as the real ones: no gap of its own, the rows' padding does it */
.sk-list {
    gap: 0;
    padding: 0;
}
.search {
    width: min(360px, 100%);
}
.bad {
    color: var(--error);
    font-weight: 500;
}
.list {
    padding: 6px 8px 6px 18px;
}
.empty {
    margin: 14px 0;
}
.row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 72px;
    padding: 10px 0;
}
.list-wrap > .row + .row {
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
.state {
    margin-top: 2px;
    color: var(--on-sv);
}
.state.bad {
    color: var(--error);
    font-weight: 500;
}
</style>
