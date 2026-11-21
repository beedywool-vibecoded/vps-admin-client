<script setup lang="ts">
// M3 full-screen dialog (native <dialog>: focus trap and top layer for free). Top app bar: Close on
// the left, the title, the confirming action on the right; the content scrolls inside, the page
// behind does not. On wide screens: a full-height sheet, centred, up to 720 px. Escape (or the
// back gesture) and Close go through `beforeClose`, which may keep it open (discard check).
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { lockScroll, unlockScroll } from '@/lib/scrollLock';
import Icon from './Icon.vue';

const open = defineModel<boolean>({ required: true });
const props = defineProps<{ title: string; beforeClose?: () => boolean | Promise<boolean> }>();
const el = ref<HTMLDialogElement>();

let locked = false;
function sync() {
    if (!el.value) return;
    if (open.value && !el.value.open) el.value.showModal();
    if (!open.value && el.value.open) el.value.close();
    if (open.value && !locked) {
        lockScroll();
        locked = true;
    } else if (!open.value && locked) {
        unlockScroll();
        locked = false;
    }
}
watch(open, sync);
onMounted(sync);
onBeforeUnmount(() => locked && unlockScroll());

async function tryClose() {
    if (props.beforeClose && !(await props.beforeClose())) return;
    open.value = false;
}
// Escape: the browser would close it at once; the discard check decides
function onCancel(e: Event) {
    e.preventDefault();
    void tryClose();
}
defineExpose({ tryClose });
</script>

<template>
    <dialog ref="el" class="fs" :aria-label="title" @cancel="onCancel" @close="open = false">
        <header class="bar">
            <button v-tip="'Close'" type="button" class="icon-btn st" aria-label="Close" @click="tryClose">
                <Icon name="close" />
            </button>
            <h2 class="ellipsis">{{ title }}</h2>
            <slot name="action" />
        </header>
        <div class="content"><slot /></div>
    </dialog>
</template>

<style scoped>
dialog.fs {
    --dlg-bg: var(--surface, var(--bg));
    box-sizing: border-box;
    width: min(720px, 100vw);
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0 auto;
    padding: 0;
    border: none;
    border-radius: 0;
    background: var(--dlg-bg);
    color: var(--on-surface);
    overflow: hidden;
    display: none;
    flex-direction: column;
    transition:
        translate 0.24s var(--ease),
        opacity 0.24s var(--ease),
        overlay 0.24s allow-discrete,
        display 0.24s allow-discrete;
}
dialog.fs[open] {
    display: flex;
    animation: fs-up 0.4s var(--ease-decel);
}
dialog.fs:not([open]) {
    translate: 0 48px;
    opacity: 0;
}
@keyframes fs-up {
    from {
        translate: 0 64px;
        opacity: 0;
    }
}
@media (min-width: 761px) {
    dialog.fs {
        border-radius: 28px 28px 0 0;
        height: calc(100dvh - 24px);
        margin-top: 24px;
    }
}
dialog.fs::backdrop {
    background: rgba(0, 0, 0, 0.5);
    transition:
        opacity 0.24s var(--ease),
        overlay 0.24s allow-discrete,
        display 0.24s allow-discrete;
}
dialog.fs:not([open])::backdrop {
    opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
    dialog.fs,
    dialog.fs[open],
    dialog.fs::backdrop {
        transition: none;
        animation: none;
    }
}
.bar {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 64px;
    padding: 8px 12px 8px 8px;
    flex: none;
    border-bottom: 1px solid var(--sch);
}
.bar h2 {
    flex: 1;
    min-width: 0;
    font-size: 22px;
}
.content {
    flex: 1;
    min-height: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 16px 16px calc(24px + env(safe-area-inset-bottom));
}
</style>
