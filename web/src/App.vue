<script setup lang="ts">
// Root: the app lock screen first (client: nothing of the servers is rendered behind the PIN), then
// a page on its own (the client's first pairing, the panel's sign-in), or the kit's shell with the
// current page. Pages are keyed by server, so switching server starts each page afresh on the new one.
//
// What the app puts in the kit's shell: the server's picture behind everything (backdrop), the
// server's name (a switcher in the client) and the OS chip in the top bar, the Widgets button at its
// end, and the widget bar beside the content on wide screens (overlay: a flex item of the shell,
// after the content).
import { pageKey as keyOf } from '@beedywool/kit/lib/settingsTabs';
import { computed, onBeforeUnmount, watch } from 'vue';
import { useRoute } from 'vue-router';
import AppShell from '@beedywool/kit/components/AppShell.vue';
import AppSnackbar from '@beedywool/kit/components/AppSnackbar.vue';
import ConfirmDialog from '@beedywool/kit/components/ConfirmDialog.vue';
import AppLockScreen from '@beedywool/kit/components/AppLockScreen.vue';
import Icon from '@beedywool/kit/components/Icon.vue';
import { appLocked } from '@beedywool/kit/lib/applock';
import { confirmDelete } from '@beedywool/kit/lib/confirm';
import { online } from '@beedywool/kit/lib/online';
import { pageLeft } from '@beedywool/kit/lib/pageLeave';
import ServerBackground from './components/ServerBackground.vue';
import ServerSwitcher from './components/ServerSwitcher.vue';
import WidgetBar from './components/WidgetBar.vue';
import { NAV } from './app';
import { live, startLive } from './lib/live';
import { current, eraseServers, servers } from './lib/servers';
import { session } from './lib/session';
import { duration } from './lib/vpsFormat';
import { barOpen, barShown, wide } from './lib/widgets';
import { PANEL } from './lib/mode';

const route = useRoute();
const ready = computed(() => route.matched.length > 0);
// A page without the shell: the client's first pairing, the panel's sign-in
const bare = computed(() => (PANEL ? route.meta.public === true : !servers.list.length));
// Switching conversations keeps the assistant view mounted; other routes swap pages
// The settings tabs share one page (meta.tabs): switching a tab glides inside it
const pageKey = computed(
    () => `${current.value?.id ?? ''}:${route.name === 'assistant' ? '/assistant' : keyOf(route)}`
);

// Forgot PIN: there is no account to sign out of, the servers and their tokens go instead
const confirmForgot = () =>
    confirmDelete(
        'the PIN and every server',
        'This erases the saved servers from this phone. Pair them again afterwards.',
        'Erase'
    );

// The current server's live connection, while the shell shows: never behind the PIN, nor before
// the first pairing or the sign-in
let stopLive: (() => void) | undefined;
watch(
    () => !appLocked.value && ready.value && !bare.value,
    (on) => {
        stopLive?.();
        stopLive = on ? startLive() : undefined;
    },
    { immediate: true }
);
onBeforeUnmount(() => stopLive?.());
</script>

<template>
    <AppLockScreen v-if="appLocked" :confirm-forgot="confirmForgot" :forget="eraseServers" />
    <template v-else-if="ready">
        <RouterView v-if="bare" v-slot="{ Component }">
            <Transition name="page" mode="out-in" @after-leave="pageLeft">
                <component :is="Component" :key="route.path" />
            </Transition>
        </RouterView>
        <AppShell v-else :nav="NAV" topbar>
            <template #backdrop><ServerBackground /></template>
            <template #topbar>
                <ServerSwitcher
                    :menu="!PANEL"
                    :live="live && online"
                    :label="current?.name ?? session.host?.hostname ?? 'Connecting…'"
                />
                <span v-if="session.host && session.snapshot" class="chip os">
                    {{ session.host.os }} · up {{ duration(session.snapshot.uptime) }}
                </span>
            </template>
            <template #topbar-end>
                <button v-if="wide && !barOpen" class="btn btn-tonal st" type="button" @click="barOpen = true">
                    <Icon name="chart" :size="18" /> Widgets
                </button>
            </template>
            <RouterView v-slot="{ Component }">
                <Transition name="page" mode="out-in" @after-leave="pageLeft">
                    <component :is="Component" :key="pageKey" />
                </Transition>
            </RouterView>
            <template #overlay><WidgetBar v-if="barShown" /></template>
        </AppShell>
    </template>
    <ConfirmDialog />
    <AppSnackbar />
</template>

<style scoped>
.os {
    font-size: 13px;
}
@media (max-width: 760px) {
    .os {
        display: none;
    }
}
</style>
