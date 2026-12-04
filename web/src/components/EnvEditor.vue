<script setup lang="ts">
// Secrets never come back from the server; existing ones show as "unchanged" until retyped.
import Icon from '@beedywool/kit/components/Icon.vue';
import M3Checkbox from './M3Checkbox.vue';
import type { EnvVar } from '@/lib/api';

const vars = defineModel<EnvVar[]>({ required: true });

function add() {
    vars.value = [...vars.value, { key: '', value: '', secret: false }];
}
function remove(i: number) {
    vars.value = vars.value.filter((_, j) => j !== i);
}
function onValue(v: EnvVar, value: string) {
    v.value = value;
    v.keep = false;
}
// Paste KEY=value lines (a .env file) into the key field to add them all.
function onPaste(i: number, e: ClipboardEvent) {
    const text = e.clipboardData?.getData('text') ?? '';
    if (!text.includes('=') || !text.includes('\n')) return;
    e.preventDefault();
    const parsed: EnvVar[] = [];
    for (const line of text.split(/\r?\n/)) {
        const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
        if (!m) continue;
        let v = m[2]!;
        if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
        parsed.push({ key: m[1]!, value: v, secret: /SECRET|TOKEN|PASSWORD|KEY|DATABASE_URL/i.test(m[1]!) });
    }
    const next = [...vars.value];
    next.splice(i, vars.value[i]?.key ? 0 : 1, ...parsed);
    vars.value = next;
}
</script>

<template>
    <div class="env">
        <div v-for="(v, i) in vars" :key="i" class="env-row">
            <label class="tf key">
                <span class="lbl">Name</span>
                <input v-model.trim="v.key" placeholder="NAME" spellcheck="false" @paste="onPaste(i, $event)" />
            </label>
            <label class="tf val">
                <span class="lbl">Value</span>
                <input
                    :value="v.value"
                    :type="v.secret ? 'password' : 'text'"
                    :placeholder="v.keep ? 'Unchanged' : ''"
                    spellcheck="false"
                    autocomplete="off"
                    @input="onValue(v, ($event.target as HTMLInputElement).value)"
                />
            </label>
            <div class="row-acts">
                <M3Checkbox
                    v-model="v.secret"
                    v-tip="'Hidden in the panel once saved'"
                    class="secret small"
                    label="Secret"
                />
                <button
                    v-tip="'Remove'"
                    class="icon-btn st"
                    type="button"
                    :aria-label="`Remove ${v.key || 'variable'}`"
                    @click="remove(i)"
                >
                    <Icon name="trash" :size="20" />
                </button>
            </div>
        </div>
        <p v-if="!vars.length" class="muted small">No variable. Tip: paste a whole .env file into a name field.</p>
        <button class="btn btn-tonal st add" type="button" @click="add">
            <Icon name="plus" :size="18" /> Add a variable
        </button>
    </div>
</template>

<style scoped>
.env {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
/* One variable: name and value side by side, its options after them; a tile of its own on a phone */
.env-row {
    display: flex;
    align-items: center;
    gap: 8px;
}
.key {
    flex: 0 1 240px;
}
.key input,
.val input {
    font-family: var(--mono);
    font-size: 14px;
}
.key input {
    color: var(--primary);
}
.val {
    flex: 1;
}
.row-acts {
    display: flex;
    align-items: center;
    gap: 4px;
}
.secret {
    white-space: nowrap;
}
.add {
    align-self: flex-start;
}
@media (max-width: 760px) {
    .env-row {
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        padding: 12px;
        border-radius: 12px;
        background: var(--scl, var(--sc));
        border: 1px solid var(--sch);
    }
    .key {
        flex: none;
    }
    .row-acts {
        justify-content: space-between;
    }
}
</style>
