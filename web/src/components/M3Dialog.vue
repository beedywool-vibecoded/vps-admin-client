<script setup lang="ts">
// Native <dialog>: focus trap, Escape and the top layer for free.
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { lockScroll, unlockScroll } from '@/lib/scrollLock';
import Icon from './Icon.vue';

const open = defineModel<boolean>({ required: true });
// sheet : plein écran sur mobile (fiche détaillée, formulaire long), dialogue ailleurs.
// Les dialogues larges (wide) passent aussi en plein écran sur mobile.
// noClose : dialogue de confirmation M3, fermé par ses boutons (pas de croix)
defineProps<{ title: string; wide?: boolean; sheet?: boolean; noClose?: boolean }>();
const el = ref<HTMLDialogElement>();

let locked = false;
function sync() {
    if (!el.value) return;
    if (open.value && !el.value.open) el.value.showModal();
    if (!open.value && el.value.open) el.value.close();
    // The page behind a modal must not scroll.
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
</script>

<template>
    <dialog
        ref="el"
        :class="{ wide, sheet: sheet || wide }"
        :aria-label="title"
        @close="open = false"
        @click.self="open = false"
    >
        <div class="body">
            <header>
                <h2>{{ title }}</h2>
                <slot name="header" />
                <button v-if="!noClose" class="close-btn st" type="button" aria-label="Close" @click="open = false">
                    <Icon name="close" />
                </button>
            </header>
            <slot />
            <footer v-if="$slots.actions"><slot name="actions" /></footer>
        </div>
    </dialog>
</template>

<style scoped>
/* Le contenu défile à l'intérieur, à 20 px du haut et du bas : la barre de défilement reste
   sur la partie droite du bord et ne mord pas sur les coins arrondis */
dialog {
    width: min(480px, calc(100vw - 32px));
    max-height: calc(100vh - 48px);
    padding: 20px 0;
    overflow: hidden;
    border: none;
    border-radius: 28px;
    background: var(--sch);
    color: var(--on-surface);
    --dlg-bg: var(--sch);
}
dialog.wide {
    width: min(1100px, calc(100vw - 32px));
}
@media (max-width: 760px) {
    dialog.sheet {
        width: 100vw;
        max-width: none;
        height: 100dvh;
        max-height: none;
        margin: 0;
        border-radius: 0;
    }
    /* En-tête collant : le bouton de fermeture reste à portée en faisant défiler */
    dialog.sheet header {
        position: sticky;
        top: 0;
        z-index: 2;
        margin: -12px -12px 0;
        padding: 12px 12px 8px;
        background: var(--dlg-bg);
    }
    dialog.sheet {
        padding: 0;
        overflow-y: auto;
    }
    /* Plein écran : le contenu remplit l'écran, les actions restent en bas même sur un court formulaire */
    dialog.sheet .body {
        box-sizing: border-box;
        min-height: 100%;
        overflow: visible;
        max-height: none;
        padding: 12px 12px calc(16px + env(safe-area-inset-bottom));
    }
    dialog.sheet[open] {
        animation: sheet-up 0.32s var(--ease-decel);
    }
    /* Actions toujours visibles en bas de l'écran */
    dialog.sheet footer {
        position: sticky;
        bottom: 0;
        z-index: 2;
        margin: 0 -12px calc(-16px - env(safe-area-inset-bottom));
        margin-top: auto;
        padding: 12px 12px calc(12px + env(safe-area-inset-bottom));
        background: var(--dlg-bg);
        box-shadow: 0 -1px 0 var(--outline-v);
    }
}
@keyframes sheet-up {
    from {
        translate: 0 40px;
        opacity: 0;
    }
}
/* Pliable à moitié ouvert : le dialogue s'ouvre dans la moitié droite, jamais sur la charnière */
@media (horizontal-viewport-segments: 2) {
    dialog,
    dialog.wide {
        width: calc(env(viewport-segment-width 1 0) - 32px);
        max-width: none;
        margin-left: calc(env(viewport-segment-left 1 0) + 16px);
        margin-right: 16px;
    }
}
dialog::backdrop {
    background: rgba(0, 0, 0, 0.5);
}
.body {
    overscroll-behavior: contain;
}
dialog[open] {
    animation: pop 0.3s var(--ease-decel);
}
/* Fermeture animée : le dialogue et le voile s'effacent avant de quitter la couche supérieure */
dialog {
    transition:
        opacity 0.18s var(--ease),
        scale 0.18s var(--ease),
        translate 0.2s var(--ease),
        overlay 0.2s allow-discrete,
        display 0.2s allow-discrete;
}
dialog:not([open]) {
    opacity: 0;
    scale: 0.96;
}
dialog.sheet:not([open]) {
    scale: 1;
}
dialog::backdrop {
    transition:
        opacity 0.2s var(--ease),
        overlay 0.2s allow-discrete,
        display 0.2s allow-discrete;
}
dialog:not([open])::backdrop {
    opacity: 0;
}
@media (max-width: 760px) {
    dialog.sheet:not([open]) {
        translate: 0 40px;
    }
}
@media (prefers-reduced-motion: reduce) {
    dialog,
    dialog::backdrop,
    dialog[open] {
        transition: none;
        animation: none;
    }
}
@keyframes pop {
    from {
        opacity: 0;
        scale: 0.94;
    }
}
.body {
    /* Sur la surface du dialogue (sch), champs et surfaces internes montent d'un cran, sinon
     ils se confondent avec le fond (le champ rempli M3 est en surface-container-highest) */
    --sch: var(--schh);
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding: 0 24px 8px;
    max-height: calc(100vh - 88px);
    overflow-x: hidden;
    overflow-y: auto;
}
header {
    display: flex;
    align-items: center;
    gap: 12px;
}
header h2 {
    flex: 1;
    font-size: 22px;
}
footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}
</style>
