<script setup lang="ts">
// Root: the app lock screen first (nothing of the servers is rendered behind the PIN), then the
// first pairing on its own, or the shell with the current page. Pages are keyed by server, so
// switching server starts each page afresh on the new one.
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { pageLeft } from './lib/pageLeave';
import AppShell from './components/AppShell.vue';
import AppSnackbar from './components/AppSnackbar.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import AppLockScreen from './components/AppLockScreen.vue';
import { appLocked } from './lib/applock';
import { current, servers } from './lib/servers';

const route = useRoute();
const ready = computed(() => route.matched.length > 0);
const firstRun = computed(() => !servers.list.length);
// Switching conversations keeps the assistant view mounted; other routes swap pages
const pageKey = computed(() => `${current.value?.id ?? ''}:${route.name === 'assistant' ? '/assistant' : route.path}`);
</script>

<template>
    <AppLockScreen v-if="appLocked" />
    <template v-else-if="ready">
        <RouterView v-if="firstRun" v-slot="{ Component }">
            <Transition name="page" mode="out-in" @after-leave="pageLeft">
                <component :is="Component" :key="route.path" />
            </Transition>
        </RouterView>
        <AppShell v-else>
            <RouterView v-slot="{ Component }">
                <Transition name="page" mode="out-in" @after-leave="pageLeft">
                    <component :is="Component" :key="pageKey" />
                </Transition>
            </RouterView>
        </AppShell>
    </template>
    <ConfirmDialog />
    <AppSnackbar />
</template>
