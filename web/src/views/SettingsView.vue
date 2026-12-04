<script setup lang="ts">
// Settings: "This server" (the panel's settings of the current server: background, devices, alerts,
// audit log…) and "This app" (this phone: theme, the paired servers, app lock, install, updates).
// The panel has no paired servers and no app lock: "This browser" keeps the theme, install and updates,
// and the title gets Sign out.
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Icon from '@beedywool/kit/components/Icon.vue';
import AppTabs from '@beedywool/kit/components/AppTabs.vue';
import AppLockSettings from '@beedywool/kit/components/AppLockSettings.vue';
import M3Dialog from '@beedywool/kit/components/M3Dialog.vue';
import ServerSettingsView from './ServerSettingsView.vue';
import { SEEDS, external, mode, seed, type ThemeMode } from '@beedywool/kit/lib/theme';
import { APP } from '@/app';
import { confirmDelete } from '@beedywool/kit/lib/confirm';
import M3Menu, { type MenuItem } from '@beedywool/kit/components/M3Menu.vue';
import { current, moveServer, removeServer, renameServer, servers, type Server, hostOf } from '@/lib/servers';
import { toast } from '@beedywool/kit/lib/ui';
import { PANEL } from '@/lib/mode';
import { signOut } from '@/lib/panelAuth';
import { ago } from '@/lib/vpsFormat';
import {
    applyUpdate,
    canInstall,
    checkForUpdate,
    install,
    installed,
    isIOS,
    updateAvailable,
    updateChecking,
    updateMessage,
} from '@beedywool/kit/lib/pwa';

const route = useRoute();
const router = useRouter();
const TABS = [
    { id: 'server', label: 'This server', icon: 'server' as const },
    { id: 'app', label: PANEL ? 'This browser' : 'This app', icon: PANEL ? ('devices' as const) : ('phone' as const) },
];
const tab = ref(route.query.tab === 'app' || !current.value ? 'app' : 'server');
watch(tab, (t) => void router.replace({ query: t === 'app' ? { tab: 'app' } : {} }));

const MODES: { id: ThemeMode; label: string; icon: 'sun' | 'moon' | 'devices' }[] = [
    { id: 'light', label: 'Light', icon: 'sun' },
    { id: 'dark', label: 'Dark', icon: 'moon' },
    { id: 'system', label: 'System', icon: 'devices' },
];

const renaming = ref<Server | null>(null);
const newName = ref('');
const renameOpen = computed({ get: () => Boolean(renaming.value), set: (v: boolean) => !v && (renaming.value = null) });
function startRename(s: Server) {
    renaming.value = s;
    newName.value = s.name;
}
function saveRename() {
    if (renaming.value) renameServer(renaming.value.id, newName.value);
    renaming.value = null;
}
async function forget(s: Server) {
    if (!(await confirmDelete(s.name, 'Its token is deleted from this phone.', 'Remove'))) return;
    removeServer(s.id);
    toast(`${s.name} removed`);
    if (!servers.list.length) void router.replace('/add');
}
// Reorder, rename and remove in one menu: the row keeps the whole width for the name
function serverMenu(s: Server, i: number): MenuItem[] {
    return [
        { label: 'Rename', icon: 'edit', run: () => startRename(s) },
        { label: 'Move up', icon: 'chevronUp', disabled: i === 0, run: () => moveServer(s.id, -1) },
        {
            label: 'Move down',
            icon: 'chevron',
            disabled: i === servers.list.length - 1,
            run: () => moveServer(s.id, 1),
        },
        { label: 'Remove from this phone', icon: 'remove', danger: true, run: () => void forget(s) },
    ];
}
</script>

<template>
    <div class="page">
        <div class="page-title">
            <h1>Settings</h1>
            <span v-if="PANEL" class="acts">
                <button class="btn btn-outlined st" type="button" @click="signOut(router)">
                    <Icon name="logout" :size="18" /> Sign out
                </button>
            </span>
        </div>
        <AppTabs v-model="tab" :tabs="TABS" label="Settings" />

        <ServerSettingsView v-if="tab === 'server' && current" :key="current.id" />

        <div v-else class="cols">
            <div class="col">
                <section class="card">
                    <div class="card-head">
                        <Icon name="palette" />
                        <h2>Appearance</h2>
                    </div>
                    <p v-if="external" class="ext-note small" role="status">
                        Set by the Launcher. Turn off “Share my theme with apps” there to change it here.
                    </p>
                    <div class="setting">
                        <div class="grow">
                            <div>Theme</div>
                            <div class="muted small">Saved in this browser</div>
                        </div>
                        <div
                            :inert="Boolean(external)"
                            :class="{ 'ext-off': external }"
                            class="segmented"
                            role="radiogroup"
                            aria-label="Theme"
                        >
                            <button
                                v-for="m in MODES"
                                :key="m.id"
                                type="button"
                                role="radio"
                                class="st"
                                :class="{ on: mode === m.id }"
                                :aria-checked="mode === m.id"
                                @click="mode = m.id"
                            >
                                <Icon :name="m.icon" :size="18" /> {{ m.label }}
                            </button>
                        </div>
                    </div>
                    <div class="setting col">
                        <div>
                            <div>Seed color</div>
                            <div class="muted small">The whole palette comes from it, like Material You</div>
                        </div>
                        <div
                            :inert="Boolean(external)"
                            :class="{ 'ext-off': external }"
                            class="seeds"
                            role="radiogroup"
                            aria-label="Seed color"
                        >
                            <button
                                v-for="s in SEEDS"
                                :key="s.hex"
                                v-tip="s.name"
                                type="button"
                                role="radio"
                                class="seed st"
                                :class="{ on: seed.toLowerCase() === s.hex.toLowerCase() }"
                                :aria-checked="seed.toLowerCase() === s.hex.toLowerCase()"
                                :aria-label="s.name"
                                :style="{ background: s.hex }"
                                @click="seed = s.hex"
                            >
                                <Icon v-if="seed.toLowerCase() === s.hex.toLowerCase()" name="check" :size="20" />
                            </button>
                        </div>
                    </div>
                </section>

                <section v-if="!PANEL" class="card">
                    <div class="card-head">
                        <Icon name="server" />
                        <h2>Servers</h2>
                        <RouterLink to="/add" class="btn btn-tonal st"
                            ><Icon name="plus" :size="18" /> Add a server</RouterLink
                        >
                    </div>
                    <p class="muted small note">Kept on this phone only. The app lock keeps them behind a PIN.</p>
                    <div v-for="(s, i) in servers.list" :key="s.id" class="setting srv rise-in">
                        <span class="dot" :class="{ on: s.id === current?.id }" aria-hidden="true" />
                        <div class="grow">
                            <div class="ellipsis">{{ s.name }}</div>
                            <div class="muted small ellipsis">{{ hostOf(s) }} · paired {{ ago(s.added) }}</div>
                        </div>
                        <M3Menu :items="serverMenu(s, i)" :label="`Actions for ${s.name}`" />
                    </div>
                </section>
            </div>
            <div class="col">
                <section v-if="!PANEL" class="card">
                    <div class="card-head">
                        <Icon name="pin" />
                        <h2>App lock</h2>
                    </div>
                    <AppLockSettings />
                </section>

                <section class="card">
                    <div class="card-head">
                        <Icon name="download" />
                        <h2>App</h2>
                    </div>
                    <div class="setting">
                        <div class="grow">
                            <div>Install</div>
                            <div class="muted small">
                                {{
                                    installed
                                        ? 'Installed as an app.'
                                        : canInstall
                                          ? 'Opens like an app, from the home screen.'
                                          : isIOS
                                            ? 'Share, then Add to Home Screen.'
                                            : 'Use the browser menu to install it.'
                                }}
                            </div>
                        </div>
                        <button v-if="canInstall" type="button" class="btn btn-filled st" @click="install">
                            <Icon name="download" :size="18" /> Install {{ APP.name }}
                        </button>
                    </div>
                    <div class="setting">
                        <div class="grow">
                            <div>Updates</div>
                            <div class="muted small">
                                {{ updateMessage || `${APP.name} updates itself in the background.` }}
                            </div>
                        </div>
                        <button v-if="updateAvailable" type="button" class="btn btn-filled st" @click="applyUpdate">
                            <Icon name="update" :size="18" /> Update now
                        </button>
                        <button
                            type="button"
                            class="btn btn-tonal st"
                            :disabled="updateChecking"
                            @click="checkForUpdate"
                        >
                            <Icon name="reset" :size="18" /> Check for updates
                        </button>
                    </div>
                </section>
            </div>
        </div>

        <M3Dialog v-model="renameOpen" title="Rename server">
            <form id="rename" @submit.prevent="saveRename">
                <label class="tf"
                    ><span class="lbl">Name in this app</span><input v-model="newName" maxlength="60" required
                /></label>
            </form>
            <template #actions>
                <span class="spacer" />
                <button type="button" class="btn btn-text st" @click="renaming = null">Cancel</button>
                <button type="submit" form="rename" class="btn btn-filled st">Save</button>
            </template>
        </M3Dialog>
    </div>
</template>

<style scoped>
.cols {
    display: flex;
    gap: 16px;
    align-items: flex-start;
}
.col {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
}
@media (max-width: 900px) {
    .cols {
        flex-direction: column;
        align-items: stretch;
    }
}
.setting {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 14px 0;
    border-top: 1px solid var(--sch);
    flex-wrap: wrap;
}
.card-head + .setting {
    border-top: none;
    padding-top: 4px;
}
.setting.col {
    flex-direction: column;
    align-items: stretch;
}
.setting > .grow {
    flex: 1 1 240px;
}
.seeds {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
}
.seed {
    width: 44px;
    height: 44px;
    border-radius: 22px;
    border: none;
    padding: 0;
    color: #fff;
    display: grid;
    place-items: center;
    transition: box-shadow 0.2s var(--ease);
}
.seed.on {
    box-shadow:
        0 0 0 3px var(--sc),
        0 0 0 5px var(--on-surface);
}

/* Theme controlled by the Launcher: the controls stay visible but can't be used */
.ext-off {
    opacity: 0.38;
}
.ext-note {
    margin: 0 0 12px;
    padding: 10px 14px;
    border-radius: 12px;
    background: var(--tc);
    color: var(--on-tc);
}
.av {
    width: 40px;
    height: 40px;
    border-radius: 20px;
    object-fit: cover;
    flex: none;
}
.av.ph {
    display: grid;
    place-items: center;
    background: var(--pc);
    color: var(--on-pc);
    font-weight: 600;
}
.srv .dot {
    width: 10px;
    height: 10px;
    border-radius: 5px;
    background: var(--outline-v);
    flex: none;
}
.srv .dot.on {
    background: var(--primary);
}
.srv .grow {
    min-width: 0;
}
.acts {
    display: flex;
    gap: 2px;
}
.acts .icon-btn:disabled {
    opacity: 0.35;
}
.danger {
    color: var(--error);
}
.note {
    margin: 0 0 4px;
}
.spacer {
    flex: 1;
}
</style>
