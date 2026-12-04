<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import Icon from '@beedywool/kit/components/Icon.vue';
import M3Shape from '@beedywool/kit/components/M3Shape.vue';
import ShapeLoader from '@beedywool/kit/components/ShapeLoader.vue';
import { api, type AppView, type GitHubStatus } from '@/lib/api';
import { BUILD_LABEL, STATUS_LABEL, appChip } from '@/lib/deploys';
import { ago } from '@/lib/vpsFormat';
import { confirm } from '@/lib/panelConfirm';
import { toast, toastError } from '@beedywool/kit/lib/ui';
import type { ShapeKind } from '@beedywool/kit/lib/shapes';

const route = useRoute();
const apps = ref<AppView[]>([]);
const gh = ref<GitHubStatus | null>(null);
const loading = ref(true);
const connecting = ref(false);
const SHAPES: ShapeKind[] = ['cookie', 'clover', 'sunny', 'flower'];

async function load() {
    try {
        const [a, g] = await Promise.all([api.apps(), api.github()]);
        apps.value = a.apps;
        gh.value = g;
    } catch (e) {
        toastError(e);
    } finally {
        loading.value = false;
    }
}

// GitHub's manifest flow is a top-level form POST; the agent receives the result.
async function connect() {
    connecting.value = true;
    try {
        const { url, manifest } = await api.githubManifest();
        const form = document.createElement('form');
        form.method = 'post';
        form.action = url;
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'manifest';
        input.value = manifest;
        form.append(input);
        document.body.append(form);
        form.submit();
    } catch (e) {
        toastError(e);
        connecting.value = false;
    }
}

async function disconnect() {
    const ok = await confirm({
        title: 'Disconnect GitHub?',
        body: 'Apps keep running but can’t redeploy until GitHub is connected again.',
        action: 'Disconnect',
        danger: true,
    });
    if (!ok) return;
    try {
        await api.githubDisconnect();
        await load();
    } catch (e) {
        toastError(e);
    }
}

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
    const g = route.query.github;
    if (g === 'installed') toast('GitHub is connected. Pick a repository to deploy.');
    if (g === 'failed' || g === 'expired') toast('GitHub did not finish connecting, try again.', true);
    load();
    timer = setInterval(load, 10000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
    <div class="page">
        <div class="page-title">
            <h1>Apps</h1>
            <RouterLink to="/apps/new" class="btn btn-filled st"><Icon name="plus" :size="20" /> New app</RouterLink>
        </div>

        <section v-if="gh && !gh.connected" class="card connect" :class="{ later: apps.length }">
            <div class="card-head">
                <Icon name="github" />
                <h2>Deploy from GitHub</h2>
            </div>
            <div>
                <p class="muted">
                    Creates a private GitHub App: it reads only the repositories you choose and redeploys on push.
                </p>
                <p class="muted small">
                    You can also deploy any public repository from its URL without connecting GitHub, using
                    <RouterLink to="/apps/new">New app</RouterLink>.
                </p>
            </div>
            <button class="btn btn-filled st" type="button" :disabled="connecting" @click="connect">
                <Icon name="github" :size="20" /> Connect GitHub
            </button>
        </section>

        <section v-else-if="gh?.connected" class="card gh">
            <Icon name="github" :size="28" />
            <div class="grow">
                <div class="name">{{ gh.app?.owner }}</div>
                <div class="muted small">
                    {{ gh.app?.name }} ·
                    {{
                        gh.installations?.length
                            ? `installed on ${gh.installations.map((i) => i.account).join(', ')}`
                            : 'not installed on any account yet'
                    }}
                </div>
            </div>
            <a :href="gh.app?.installUrl" class="btn btn-text st" target="_blank" rel="noopener">Choose repositories</a>
            <button class="btn btn-text st" type="button" @click="disconnect">Disconnect</button>
        </section>

        <p v-if="gh && !gh.domains" class="muted small" :class="{ later: apps.length }">
            No reverse proxy, so no public domains. Apps can still use Tailscale or stay local.
        </p>

        <div v-if="loading" class="loading-block"><ShapeLoader label="Loading apps" /></div>
        <section v-else-if="!apps.length && gh?.connected" class="card empty">
            <M3Shape kind="flower" :size="64" fill="var(--pc)" />
            <p class="muted">No app yet. Pick a repository and it is online in a few minutes.</p>
            <RouterLink to="/apps/new" class="btn btn-tonal st">New app</RouterLink>
        </section>

        <RouterLink v-for="(a, i) in apps" :key="a.id" :to="`/apps/${a.id}`" class="card app st rise-in">
            <M3Shape :kind="SHAPES[i % SHAPES.length]!" :size="48" :fill="i % 2 ? 'var(--secc)' : 'var(--pc)'" />
            <div class="grow">
                <div class="name">
                    {{ a.id }}
                    <span v-if="a.dir" v-tip="a.dir" class="chip folder-chip"
                        ><Icon name="folder" :size="14" /> Existing folder</span
                    >
                </div>
                <div class="muted small ellipsis">
                    {{ a.repo }} · {{ a.branch }} · {{ BUILD_LABEL[a.build]
                    }}<template v-if="a.domain"> · {{ a.domain }}</template>
                </div>
            </div>
            <div class="deploy small">
                <span class="chip" :class="appChip(a.status, a.latest).cls">{{
                    appChip(a.status, a.latest).label
                }}</span>
                <template v-if="a.latest">
                    <span class="chip" :class="a.latest.status">{{ STATUS_LABEL[a.latest.status] }}</span>
                    <span class="muted">{{ a.latest.sha.slice(0, 7) }} · {{ ago(a.latest.createdAt) }}</span>
                </template>
                <span v-else class="muted">Never deployed</span>
            </div>
            <Icon name="chevron-right" />
        </RouterLink>
    </div>
</template>

<style scoped>
.folder-chip {
    gap: 4px;
    font-weight: 400;
}
/* With apps already there, they come first and the invitation to connect GitHub after them */
.later {
    order: 5;
}
.connect {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
}
.connect .card-head {
    margin-bottom: 4px;
}
.connect p {
    margin: 0 0 8px;
    max-width: 640px;
}
.gh {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 14px;
    padding: 14px 18px;
}
.empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 36px;
    text-align: center;
}
.app {
    display: flex;
    align-items: center;
    gap: 16px;
    color: inherit;
    text-decoration: none;
}
.name {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 17px;
    font-weight: 500;
}
.deploy {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
}
.chip.live {
    background: var(--ok);
    color: var(--on-ok);
}
.chip.failed {
    background: var(--bad);
    color: var(--on-bad);
}
.chip.building,
.chip.starting,
.chip.queued {
    background: var(--warn);
    color: var(--on-warn);
}
/* Phone: the deployment's status chip, commit and time go under the repository line */
@media (max-width: 760px) {
    .app {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        column-gap: 14px;
        row-gap: 6px;
    }
    .app > svg:first-child {
        grid-row: span 2;
    }
    .deploy {
        grid-column: 2;
        grid-row: 2;
        flex-direction: row;
        align-items: center;
        gap: 6px;
        min-width: 0;
    }
    .deploy .muted {
        min-width: 0;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
    }
    .app > :last-child {
        grid-column: 3;
        grid-row: 1 / span 2;
    }
}
</style>
