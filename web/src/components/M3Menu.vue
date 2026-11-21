<script setup lang="ts">
// M3 overflow menu: an icon button that opens a list of actions under it
import { nextTick, onBeforeUnmount, ref } from 'vue';
import Icon, { type IconName } from './Icon.vue';

export interface MenuItem {
    label: string;
    icon: IconName;
    danger?: boolean;
    disabled?: boolean;
    run: () => void;
}
defineProps<{ items: MenuItem[]; label?: string }>();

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
    root.value?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
}
function hide() {
    open.value = false;
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', onKey);
}
function pick(i: MenuItem) {
    hide();
    i.run();
}
onBeforeUnmount(hide);
</script>

<template>
    <div ref="root" class="menu-host">
        <button
            v-tip="label ?? 'More actions'"
            type="button"
            class="icon-btn st"
            :aria-label="label ?? 'More actions'"
            aria-haspopup="menu"
            :aria-expanded="open"
            @click="open ? hide() : show()"
        >
            <Icon name="more" />
        </button>
        <Transition name="menu">
            <div v-if="open" class="menu" role="menu">
                <button
                    v-for="i in items"
                    :key="i.label"
                    type="button"
                    role="menuitem"
                    class="item st"
                    :class="{ danger: i.danger }"
                    :disabled="i.disabled"
                    @click="pick(i)"
                >
                    <Icon :name="i.icon" :size="20" />
                    <span>{{ i.label }}</span>
                </button>
            </div>
        </Transition>
    </div>
</template>

<style scoped>
.menu-host {
    position: relative;
    flex: none;
}
.menu {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    z-index: 30;
    min-width: 220px;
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
    height: 48px;
    padding: 0 16px;
    border: none;
    background: none;
    color: var(--on-surface);
    font-size: 14px;
    font-weight: 500;
    text-align: left;
    white-space: nowrap;
}
.item .ms {
    color: var(--on-sv);
}
.item.danger,
.item.danger .ms {
    color: var(--error);
}
.menu-enter-active,
.menu-leave-active {
    transition:
        opacity 0.15s var(--ease),
        scale 0.2s var(--ease-decel);
    transform-origin: top right;
}
.menu-enter-from,
.menu-leave-to {
    opacity: 0;
    scale: 0.92;
}
</style>
