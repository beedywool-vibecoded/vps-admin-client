<script setup lang="ts" generic="T extends string">
// M3 exposed dropdown menu. Replaces <select>, whose popup is drawn by the browser.
// Keyboard: arrows move, Enter or Space picks, Escape closes, letters jump.
// `searchable` : champ de recherche en tête du menu pour les longues listes (devises…).
import { computed, nextTick, onBeforeUnmount, ref } from 'vue';
import Icon from './Icon.vue';

export interface Option<V> {
    value: V;
    label: string;
    hint?: string;
    // Shown at 38 % and not pickable: a choice the server doesn't offer right now (its hint says why)
    disabled?: boolean;
}

const model = defineModel<T>({ required: true });
const props = defineProps<{ options: Option<T>[]; label: string; disabled?: boolean; searchable?: boolean }>();
const query = ref('');
const search = ref<HTMLInputElement>();
// Options affichées : toutes, ou celles qui contiennent le texte cherché (libellé, détail ou code)
const shown = computed(() => {
    const q = query.value.trim().toLowerCase();
    if (!q) return props.options;
    return props.options.filter((o) => `${o.value} ${o.label} ${o.hint ?? ''}`.toLowerCase().includes(q));
});

const open = ref(false);
const active = ref(0);
const root = ref<HTMLElement>();
const list = ref<HTMLElement>();
const id = `sel-${Math.random().toString(36).slice(2, 8)}`;
const current = computed(() => props.options.find((o) => o.value === model.value));

// Fait défiler la liste elle-même (jamais la page) jusqu'à l'option active
function reveal() {
    const l = list.value;
    const el = l?.querySelector<HTMLElement>(`[data-i="${active.value}"]`);
    if (!l || !el) return;
    if (el.offsetTop < l.scrollTop) l.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > l.scrollTop + l.clientHeight)
        l.scrollTop = el.offsetTop + el.offsetHeight - l.clientHeight;
}
const up = ref(false);
// Menu plus large que le champ (recherche) : ouvert vers la gauche s'il déborderait à droite
const alignRight = ref(false);
async function show() {
    const r = root.value?.getBoundingClientRect();
    up.value = Boolean(r && r.bottom + 330 > window.innerHeight && r.top > 330);
    alignRight.value = Boolean(r && r.left + 280 > window.innerWidth - 8);
    if (props.disabled) return;
    open.value = true;
    query.value = '';
    active.value = Math.max(
        0,
        shown.value.findIndex((o) => o.value === model.value)
    );
    document.addEventListener('pointerdown', outside, true);
    await nextTick();
    if (props.searchable) search.value?.focus({ preventScroll: true });
    reveal();
}
function hide() {
    open.value = false;
    query.value = '';
    document.removeEventListener('pointerdown', outside, true);
}
function outside(e: Event) {
    if (!root.value?.contains(e.target as Node)) hide();
}
function pick(i: number) {
    const o = shown.value[i];
    if (o?.disabled) return;
    if (o) model.value = o.value;
    hide();
}
function move(d: number) {
    const n = shown.value.length;
    if (!n) return;
    // Skips the options that can't be picked
    for (let k = 0; k < n; k++) {
        active.value = (active.value + d + n) % n;
        if (!shown.value[active.value]?.disabled) break;
    }
    nextTick(reveal);
}
function onKey(e: KeyboardEvent) {
    if (props.disabled) return;
    if (!open.value) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
            e.preventDefault();
            show();
        }
        return;
    }
    if (e.key === 'ArrowDown') move(1);
    else if (e.key === 'ArrowUp') move(-1);
    else if (e.key === 'Home') active.value = 0;
    else if (e.key === 'End') active.value = shown.value.length - 1;
    else if (e.key === 'Enter' || (e.key === ' ' && !props.searchable)) pick(active.value);
    else if (e.key === 'Escape' || e.key === 'Tab') return hide();
    else if (props.searchable)
        return; // les lettres vont dans le champ de recherche
    else if (e.key.length === 1) {
        const i = props.options.findIndex(
            (o, j) => j > active.value && o.label.toLowerCase().startsWith(e.key.toLowerCase())
        );
        const k = i >= 0 ? i : props.options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()));
        if (k >= 0) active.value = k;
        return;
    } else return;
    e.preventDefault();
}
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside, true));
</script>

<template>
    <div ref="root" class="select" :class="{ open, disabled }">
        <button
            type="button"
            class="field-btn st"
            role="combobox"
            :aria-expanded="open"
            :aria-controls="id"
            :aria-activedescendant="open ? `${id}-${active}` : undefined"
            :aria-label="label"
            :disabled="disabled"
            @click="open ? hide() : show()"
            @keydown="onKey"
        >
            <span class="lbl">{{ label }}</span>
            <span class="val">{{ current?.label ?? '' }}</span>
            <Icon name="chevron" :size="20" class="chev" />
        </button>
        <Transition name="menu">
            <ul
                v-if="open"
                :id="id"
                ref="list"
                class="menu"
                :class="{ up, searchable, right: alignRight }"
                role="listbox"
                :aria-label="label"
            >
                <li v-if="searchable" class="search" role="presentation">
                    <Icon name="search" :size="18" />
                    <input
                        ref="search"
                        v-model="query"
                        :placeholder="`Search ${label.toLowerCase()}`"
                        :aria-label="`Search ${label.toLowerCase()}`"
                        autocomplete="off"
                        @input="active = 0"
                        @keydown="onKey"
                    />
                </li>
                <li v-if="searchable && !shown.length" class="empty" role="presentation">No match</li>
                <li
                    v-for="(o, i) in shown"
                    :id="`${id}-${i}`"
                    :key="o.value"
                    :data-i="i"
                    role="option"
                    class="opt"
                    :class="{ active: i === active, sel: o.value === model, off: o.disabled }"
                    :aria-selected="o.value === model"
                    :aria-disabled="o.disabled || undefined"
                    @pointerenter="active = i"
                    @click="pick(i)"
                >
                    <span class="grow">
                        <span class="opt-label">{{ o.label }}</span>
                        <span v-if="o.hint" class="opt-hint">{{ o.hint }}</span>
                    </span>
                    <Icon v-if="o.value === model" name="check" :size="18" />
                </li>
            </ul>
        </Transition>
    </div>
</template>

<style scoped>
.opt.off {
    opacity: 0.38;
    cursor: default;
}
.select {
    position: relative;
}
/* Champ ouvert au-dessus de ses voisins : leur fond ne peut pas recouvrir le menu */
.select.open {
    z-index: 40;
}
.field-btn {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    width: 100%;
    min-height: 56px;
    padding: 8px 12px 8px 16px;
    border: none;
    border-bottom: 2px solid var(--on-sv);
    border-radius: 12px 12px 4px 4px;
    background: var(--sch);
    color: var(--on-surface);
    text-align: left;
    transition: border-color 0.2s var(--ease);
}
.open .field-btn,
.field-btn:focus-visible {
    border-bottom-color: var(--primary);
    outline: none;
}
.lbl {
    grid-column: 1;
    font-size: 12px;
    font-weight: 500;
    color: var(--primary);
}
.val {
    grid-column: 1;
    font-size: 15px;
}
.chev {
    grid-column: 2;
    grid-row: 1 / span 2;
    color: var(--on-sv);
    transition: rotate 0.25s var(--ease);
}
.open .chev {
    rotate: 180deg;
}
.menu {
    position: absolute;
    z-index: 30;
    left: 0;
    right: 0;
    top: calc(100% + 4px);
    max-height: 320px;
    overflow-y: auto;
    margin: 0;
    padding: 8px 0;
    list-style: none;
    border-radius: 16px;
    background: var(--schh);
    box-shadow:
        0 2px 6px rgba(0, 0, 0, 0.25),
        0 8px 24px rgba(0, 0, 0, 0.3);
    transform-origin: top center;
}
.menu.up {
    top: auto;
    bottom: calc(100% + 4px);
    transform-origin: bottom center;
}
.opt {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    padding: 6px 16px;
    cursor: pointer;
    font-size: 15px;
}
.opt.active {
    background: color-mix(in srgb, var(--on-surface) 8%, transparent);
}
.opt.sel {
    color: var(--primary);
}
.opt-label,
.opt-hint {
    display: block;
}
.opt-hint {
    font-size: 12px;
    color: var(--on-sv);
}
.menu-enter-active {
    transition:
        opacity 0.15s,
        scale 0.25s var(--ease-decel);
}
.menu-leave-active {
    transition: opacity 0.1s;
}
.menu-enter-from {
    opacity: 0;
    scale: 1 0.8;
}
.menu-leave-to {
    opacity: 0;
}
.disabled {
    opacity: 0.5;
}
.menu.searchable {
    min-width: min(280px, calc(100vw - 32px));
}
.menu.searchable.right {
    left: auto;
    right: 0;
}
/* Recherche collée en haut du menu pendant le défilement */
.search {
    position: sticky;
    top: -8px;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: -8px 0 4px;
    padding: 10px 14px;
    background: inherit;
    border-bottom: 1px solid var(--outline-v);
    color: var(--on-sv);
}
.search input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: none;
    font-size: 14px;
    color: var(--on-surface);
}
.empty {
    padding: 10px 16px;
    color: var(--on-sv);
    font-size: 14px;
}
</style>
