<script setup lang="ts">
// Settings: the kit's page, its tab in the address (/settings/servers). No kit sign-in in either build.
// General: the kit's Appearance and App, then (client) the app lock, About last.
// Client: Servers (the paired servers kept on this phone: rename, reorder, remove), This server (the
// current server's own settings: background, alerts, setup, devices, activity, installer).
// Panel: This server, then Account (this browser's sign-in: add a passkey, sign out).
// Old links: /settings?tab=app (the 401 toast before) opens Servers in the client, General in the panel.
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import Icon from '@beedywool/kit/components/Icon.vue';
import M3Dialog from '@beedywool/kit/components/M3Dialog.vue';
import M3Menu, { type MenuItem } from '@beedywool/kit/components/M3Menu.vue';
import SettingsPage from '@beedywool/kit/components/SettingsPage.vue';
import type { SettingsTab } from '@beedywool/kit';
import ServerSettingsView from './ServerSettingsView.vue';
import PanelAccountCard from '@/components/PanelAccountCard.vue';
import { confirmDelete } from '@beedywool/kit/lib/confirm';
import { current, moveServer, removeServer, renameServer, servers, type Server, hostOf } from '@/lib/servers';
import { toast } from '@beedywool/kit/lib/ui';
import { PANEL } from '@/lib/mode';
import { ago } from '@/lib/vpsFormat';

const router = useRouter();
const SERVER: SettingsTab = { id: 'server', label: 'This server', short: 'Server', icon: 'server' };
const tabs = computed<SettingsTab[]>(() =>
    PANEL
        ? [SERVER, { id: 'account', label: 'Account', short: 'Account', icon: 'person' }]
        : [{ id: 'servers', label: 'Servers', short: 'Servers', icon: 'list' }, ...(current.value ? [SERVER] : [])]
);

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
    <SettingsPage :tabs="tabs">
        <template #tab-server>
            <ServerSettingsView v-if="current" :key="current.id" />
        </template>
        <template #tab-servers>
            <div class="cols">
                <div class="col">
                    <section class="card">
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
                <div class="col" />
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
        </template>
        <template #tab-account>
            <div class="cols">
                <div class="col">
                    <PanelAccountCard />
                </div>
                <div class="col" />
            </div>
        </template>
    </SettingsPage>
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
    .col:empty {
        display: none;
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
.setting > .grow {
    flex: 1 1 240px;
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
