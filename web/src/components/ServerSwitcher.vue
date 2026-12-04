<script setup lang="ts">
// The current server in the top bar, and the list of paired servers under it (M3 menu): pick one,
// add another, or manage them. The dot is the live state of the current server. Without `menu`
// (the panel: one server, the one serving it) it is only the name and the dot.
import { nextTick, onBeforeUnmount, ref } from 'vue';
import { useRouter } from 'vue-router';
import Icon from '@beedywool/kit/components/Icon.vue';
import { current, selectServer, servers, hostOf } from '@/lib/servers';

withDefaults(defineProps<{ live: boolean; label: string; menu?: boolean }>(), { menu: true });
const router = useRouter();
const open = ref(false);
const root = ref<HTMLElement>();

function outside(e: Event) {
    if (!root.value?.contains(e.target as Node)) hide();
}
function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') hide();
}
async function show() {
    open.value = true;
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', onKey);
    await nextTick();
    root.value?.querySelector<HTMLButtonElement>('[role="menuitemradio"][aria-checked="true"]')?.focus();
}
function hide() {
    open.value = false;
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', onKey);
}
function pick(id: string) {
    hide();
    selectServer(id);
}
function go(path: string) {
    hide();
    void router.push(path);
}
onBeforeUnmount(hide);
</script>

<template>
    <div v-if="!menu" class="switch-host">
        <span class="server">
            <span class="dot" :class="{ live }" aria-hidden="true" />
            <span class="ellipsis">{{ label }}</span>
        </span>
    </div>
    <div v-else ref="root" class="switch-host">
        <button
            type="button"
            class="server st"
            :aria-expanded="open"
            aria-haspopup="menu"
            :aria-label="`Server: ${label}. Switch server`"
            @click="open ? hide() : show()"
        >
            <span class="dot" :class="{ live }" aria-hidden="true" />
            <span class="ellipsis">{{ label }}</span>
            <Icon name="chevron" :size="18" class="chev" :class="{ up: open }" />
        </button>
        <Transition name="menu">
            <div v-if="open" class="menu" role="menu" aria-label="Servers">
                <button
                    v-for="s in servers.list"
                    :key="s.id"
                    type="button"
                    class="item st"
                    role="menuitemradio"
                    :aria-checked="s.id === current?.id"
                    @click="pick(s.id)"
                >
                    <Icon :name="s.id === current?.id ? 'check' : 'server'" :size="20" />
                    <span class="grow">
                        <span class="ellipsis">{{ s.name }}</span>
                        <span class="muted small ellipsis">{{ hostOf(s) }}</span>
                    </span>
                </button>
                <div class="sep" role="separator" />
                <button type="button" class="item st" role="menuitem" @click="go('/add')">
                    <Icon name="plus" :size="20" /> Add a server
                </button>
                <button type="button" class="item st" role="menuitem" @click="go('/settings?tab=app')">
                    <Icon name="tune" :size="20" /> Manage servers
                </button>
            </div>
        </Transition>
    </div>
</template>

<style scoped>
.switch-host {
    position: relative;
    min-width: 0;
}
.server {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    max-width: 320px;
    height: 40px;
    padding: 0 10px 0 14px;
    border-radius: 20px;
    border: 1px solid var(--outline-v);
    background: transparent;
    color: var(--on-surface);
    font-weight: 500;
}
span.server {
    padding: 0 14px;
}
.dot {
    width: 8px;
    height: 8px;
    border-radius: 4px;
    background: var(--outline);
    flex-shrink: 0;
    transition: background 0.3s var(--ease);
}
.dot.live {
    background: var(--ok);
}
.chev {
    color: var(--on-sv);
    transition: rotate 0.25s var(--ease);
}
.chev.up {
    rotate: 180deg;
}
.menu {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    z-index: 30;
    min-width: 260px;
    max-width: min(360px, calc(100vw - 32px));
    padding: 8px 0;
    border-radius: 16px;
    background: var(--sc);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
}
.item {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 48px;
    padding: 6px 16px;
    border: none;
    background: none;
    color: var(--on-surface);
    font-size: 14px;
    font-weight: 500;
    text-align: left;
}
.item .grow {
    display: flex;
    flex-direction: column;
    min-width: 0;
}
.item[aria-checked='true'] {
    color: var(--primary);
}
.sep {
    height: 1px;
    margin: 8px 0;
    background: var(--outline-v);
}
.menu-enter-active,
.menu-leave-active {
    transition:
        opacity 0.15s var(--ease),
        scale 0.2s var(--ease-decel);
    transform-origin: top left;
}
.menu-enter-from,
.menu-leave-to {
    opacity: 0;
    scale: 0.92;
}
</style>
