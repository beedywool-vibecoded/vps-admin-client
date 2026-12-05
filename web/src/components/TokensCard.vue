<script setup lang="ts">
// Settings > API tokens: personal tokens for another app (Beacon's "Your apps"). A token may read
// the status, and restart one app or container chosen here, nothing else: the agent refuses it
// everywhere but /api/quick/*. The token is shown once, with Copy; the server keeps its hash.
import { computed, onMounted, ref, watch } from 'vue';
import Icon from '@beedywool/kit/components/Icon.vue';
import M3Dialog from '@beedywool/kit/components/M3Dialog.vue';
import M3Reveal from '@beedywool/kit/components/M3Reveal.vue';
import M3Select from '@beedywool/kit/components/M3Select.vue';
import SwitchRow from '@beedywool/kit/components/SwitchRow.vue';
import ShapeLoader from '@beedywool/kit/components/ShapeLoader.vue';
import CollapsibleCard from '@beedywool/kit/components/CollapsibleCard.vue';
import { api, type ApiToken, type TokenScope } from '@/lib/api';
import { ago } from '@/lib/vpsFormat';
import { confirm } from '@/lib/panelConfirm';
import { toast, toastError } from '@beedywool/kit/lib/ui';

const RESTART = 'restart';

const tokens = ref<ApiToken[]>([]);
const scopes = ref<TokenScope[]>([]);
const loaded = ref(false);

async function load() {
    try {
        const r = await api.tokens();
        tokens.value = r.tokens ?? [];
        scopes.value = r.scopes ?? [];
    } catch (e) {
        toastError(e);
    } finally {
        loaded.value = true;
    }
}
onMounted(load);

const scopeLabel = (id: string) => scopes.value.find((s) => s.id === id)?.label ?? id;
function line(t: ApiToken) {
    const what = t.scopes.map((s) => (s === RESTART && t.target ? `Restart ${t.target}` : scopeLabel(s))).join(', ');
    return `${what} · ${t.lastUsedAt ? `last used ${ago(t.lastUsedAt)}` : 'never used'}`;
}

async function revoke(t: ApiToken) {
    const ok = await confirm({
        title: `Revoke ${t.name}?`,
        body: 'It stops working right away. The app that uses it will need a new token.',
        action: 'Revoke',
        danger: true,
    });
    if (!ok) return;
    try {
        await api.revokeToken(t.id);
        tokens.value = tokens.value.filter((x) => x.id !== t.id);
        toast('Token revoked');
    } catch (e) {
        toastError(e);
    }
}

// --- New token
const open = ref(false);
const name = ref('');
const chosen = ref<Record<string, boolean>>({});
const target = ref('');
const targets = ref<{ value: string; label: string; hint?: string }[]>([]);
const targetsLoaded = ref(false);
const busy = ref(false);
const made = ref('');
const restart = computed(() => Boolean(chosen.value[RESTART]));
const canCreate = computed(
    () =>
        name.value.trim().length > 0 && Object.values(chosen.value).some(Boolean) && (!restart.value || !!target.value)
);

async function loadTargets() {
    const list: { value: string; label: string; hint?: string }[] = [];
    try {
        const [a, c] = await Promise.allSettled([api.apps(), api.containers()]);
        if (a.status === 'fulfilled')
            for (const x of a.value.apps) list.push({ value: `app:${x.id}`, label: x.id, hint: 'App' });
        if (c.status === 'fulfilled')
            for (const x of c.value.containers) {
                // A deployed app's container is restarted through its app
                if (x.app) continue;
                list.push({ value: `container:${x.name}`, label: x.name, hint: 'Container' });
            }
    } finally {
        targets.value = list;
        targetsLoaded.value = true;
    }
}

function start() {
    name.value = '';
    chosen.value = Object.fromEntries(scopes.value.map((s) => [s.id, false]));
    target.value = '';
    targetsLoaded.value = false;
    made.value = '';
    open.value = true;
    void loadTargets();
}
// Closed: the token leaves the page too
watch(open, (o) => {
    if (!o) made.value = '';
});

async function create() {
    if (busy.value || !canCreate.value) return;
    busy.value = true;
    try {
        const picked = Object.keys(chosen.value).filter((k) => chosen.value[k]);
        const [kind, ...rest] = target.value.split(':');
        const r = await api.createToken({
            name: name.value.trim(),
            scopes: picked,
            target: restart.value ? { kind: kind as 'app' | 'container', id: rest.join(':') } : undefined,
        });
        tokens.value = [r.item, ...tokens.value];
        made.value = r.token;
    } catch (e) {
        toastError(e);
    } finally {
        busy.value = false;
    }
}

const field = ref<HTMLInputElement>();
async function copy() {
    try {
        await navigator.clipboard.writeText(made.value);
        toast('Token copied');
    } catch {
        // No clipboard here (an insecure page): select it for a long press
        field.value?.select();
    }
}
</script>

<template>
    <CollapsibleCard
        id="srv-tokens"
        folded
        icon="key"
        title="API tokens"
        :summary="`${tokens.length} token${tokens.length === 1 ? '' : 's'}`"
    >
        <div class="body">
            <p class="muted small about">
                For another app, like Beacon: read the status, or restart one app you choose. A token can't change
                anything else.
            </p>
            <TransitionGroup v-if="tokens.length" tag="div" name="list" class="linked">
                <div v-for="t in tokens" :key="t.id" class="tok">
                    <Icon name="key" :size="20" />
                    <div class="grow">
                        <div class="ellipsis">{{ t.name }}</div>
                        <div class="muted small">{{ line(t) }}</div>
                    </div>
                    <button
                        v-tip="'Revoke'"
                        type="button"
                        class="icon-btn st"
                        :aria-label="`Revoke ${t.name}`"
                        @click="revoke(t)"
                    >
                        <Icon name="remove" :size="20" />
                    </button>
                </div>
            </TransitionGroup>
            <p v-else-if="loaded" class="muted small none">No tokens yet.</p>
            <div class="acts">
                <button type="button" class="btn btn-tonal st" :disabled="!loaded || !scopes.length" @click="start">
                    <Icon name="plus" :size="18" /> New token
                </button>
            </div>
        </div>

        <M3Dialog v-model="open" title="New token">
            <form v-if="!made" class="form" @submit.prevent="create">
                <label class="tf">
                    <span class="lbl">Name</span>
                    <input
                        v-model="name"
                        type="text"
                        maxlength="60"
                        autocomplete="off"
                        placeholder="Beacon on my phone"
                        aria-label="Name"
                    />
                </label>
                <div class="sec-label"><Icon name="check" :size="18" /> It may</div>
                <div class="linked">
                    <SwitchRow
                        v-for="s in scopes"
                        :key="s.id"
                        v-model="chosen[s.id]!"
                        :label="s.label"
                        :hint="s.hint"
                    />
                </div>
                <M3Reveal :show="restart">
                    <M3Select
                        v-if="targets.length"
                        v-model="target"
                        label="App to restart"
                        :options="targets"
                        searchable
                    />
                    <p v-else-if="targetsLoaded" class="muted small none">No apps or containers on this server yet.</p>
                </M3Reveal>
                <button type="submit" hidden />
            </form>
            <div v-else class="form">
                <p class="small once">Copy it now: it won't be shown again.</p>
                <label class="tf">
                    <span class="lbl">{{ name }}</span>
                    <input
                        ref="field"
                        :value="made"
                        type="text"
                        readonly
                        class="mono"
                        aria-label="Token"
                        @focus="field?.select()"
                    />
                </label>
            </div>
            <template #actions>
                <span class="spacer" />
                <template v-if="!made">
                    <button type="button" class="btn btn-text st" @click="open = false">Cancel</button>
                    <button type="button" class="btn btn-filled st" :disabled="busy || !canCreate" @click="create">
                        <ShapeLoader v-if="busy" small label="Create" />
                        <Icon v-else name="plus" :size="18" />
                        Create
                    </button>
                </template>
                <template v-else>
                    <button type="button" class="btn btn-text st" @click="open = false">Done</button>
                    <button type="button" class="btn btn-filled st" @click="copy">
                        <Icon name="copy" :size="18" /> Copy
                    </button>
                </template>
            </template>
        </M3Dialog>
    </CollapsibleCard>
</template>

<style scoped>
.body,
.form {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.form {
    gap: 16px;
}
.about,
.none,
.once {
    margin: 0;
}
.tok {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 64px;
    padding: 8px 6px 8px 14px;
    background: var(--sch);
    color: var(--on-sv);
}
.grow {
    flex: 1;
    min-width: 0;
}
.grow > :first-child {
    color: var(--on-surface);
}
.acts {
    display: flex;
    gap: 8px;
}
.mono {
    font-family: ui-monospace, monospace;
    font-size: 13px;
}
</style>
