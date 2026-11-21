<script setup lang="ts">
// Neutral PIN screen over the whole app (nothing else is rendered while it shows)
import { APP } from '@/app';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import AppMark from './AppMark.vue';
import Icon from './Icon.vue';
import { eraseServers } from '@/lib/servers';
import { confirmDelete } from '@/lib/confirm';
import {
    appLock,
    biometricsAvailable,
    forgetPin,
    lockout,
    pinLength,
    tryPin,
    unlockWithBiometrics,
    waitMs,
} from '@/lib/applock';
import { now } from '@/lib/format';

const entry = ref('');
const wrong = ref(false);
const busy = ref(false);
const len = computed(() => Math.max(4, pinLength()));
const wait = computed(() => {
    void lockout.value;
    return waitMs(now.value);
});
const bio = computed(() => appLock.biometrics && biometricsAvailable.value);

const message = computed(() => {
    if (wait.value > 0) return `Too many tries. Wait ${Math.ceil(wait.value / 1000)} s.`;
    if (wrong.value) return 'Wrong PIN';
    return 'Enter your PIN';
});

async function check() {
    busy.value = true;
    const r = await tryPin(entry.value);
    busy.value = false;
    if (r === 'ok') return;
    wrong.value = true;
    entry.value = '';
}
function press(d: string) {
    if (busy.value || wait.value > 0 || entry.value.length >= 8) return;
    wrong.value = false;
    entry.value += d;
    if (entry.value.length >= len.value) void check();
}
function back() {
    entry.value = entry.value.slice(0, -1);
}
async function biometrics() {
    if (wait.value > 0) return;
    await unlockWithBiometrics();
}
function onKey(e: KeyboardEvent) {
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') back();
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

async function forgot() {
    const ok = await confirmDelete(
        'the PIN and every server',
        'This erases the saved servers from this phone. Pair them again afterwards.',
        'Erase'
    );
    if (!ok) return;
    forgetPin();
    eraseServers();
    window.location.replace('/');
}
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
</script>

<template>
    <div class="applock" role="dialog" aria-modal="true" :aria-label="`${APP.name} is locked`">
        <div class="inner">
            <AppMark :size="64" />
            <h1>{{ APP.brand }}</h1>
            <p class="msg" :class="{ bad: wrong || wait > 0 }" aria-live="polite">{{ message }}</p>
            <div class="dots" :class="{ shake: wrong }" aria-hidden="true">
                <span v-for="i in len" :key="i" class="dot" :class="{ on: i <= entry.length }" />
            </div>
            <div class="pad" role="group" aria-label="PIN">
                <button v-for="k in KEYS" :key="k" type="button" class="key st" :disabled="wait > 0" @click="press(k)">
                    {{ k }}
                </button>
                <button
                    v-if="bio"
                    type="button"
                    class="key fn st"
                    aria-label="Unlock with biometrics"
                    :disabled="wait > 0"
                    @click="biometrics"
                >
                    <Icon name="fingerprint" :size="28" />
                </button>
                <span v-else />
                <button type="button" class="key st" :disabled="wait > 0" @click="press('0')">0</button>
                <button type="button" class="key fn st" aria-label="Delete" :disabled="!entry" @click="back">
                    <Icon name="backspace" :size="24" />
                </button>
            </div>
            <button type="button" class="btn btn-text st forgot" @click="forgot">Forgot PIN?</button>
        </div>
    </div>
</template>

<style scoped>
.applock {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: grid;
    place-items: center;
    overflow-y: auto;
    padding: 24px 16px calc(24px + env(safe-area-inset-bottom));
    background: var(--surface);
    color: var(--on-surface);
}
.inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    width: 100%;
    max-width: 320px;
}
h1 {
    margin-top: 8px;
    font-size: 28px;
    letter-spacing: 0.02em;
}
.msg {
    min-height: 22px;
    margin: 0;
    color: var(--on-sv);
}
.msg.bad {
    color: var(--error);
}
.dots {
    display: flex;
    gap: 14px;
    height: 24px;
    align-items: center;
    margin: 4px 0 16px;
}
.dot {
    width: 14px;
    height: 14px;
    border-radius: 7px;
    border: 2px solid var(--outline);
    transition:
        background 0.15s var(--ease),
        border-color 0.15s var(--ease),
        scale 0.2s var(--ease-decel);
}
.dot.on {
    background: var(--primary);
    border-color: var(--primary);
    scale: 1.1;
}
.shake {
    animation: shake 0.36s var(--ease);
}
@keyframes shake {
    20%,
    60% {
        translate: -8px 0;
    }
    40%,
    80% {
        translate: 8px 0;
    }
}
.pad {
    display: grid;
    grid-template-columns: repeat(3, 76px);
    gap: 14px 22px;
    justify-content: center;
}
.key {
    width: 76px;
    height: 76px;
    border: none;
    border-radius: 38px;
    background: var(--sch);
    color: var(--on-surface);
    font-size: 28px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    display: grid;
    place-items: center;
    transition: border-radius 0.2s var(--ease);
}
.key:active:not(:disabled) {
    border-radius: 22px;
}
.key.fn {
    background: transparent;
    color: var(--on-sv);
}
.forgot {
    margin-top: 16px;
}
@media (max-height: 640px) {
    .pad {
        grid-template-columns: repeat(3, 64px);
        gap: 10px 20px;
    }
    .key {
        width: 64px;
        height: 64px;
        font-size: 24px;
    }
}
</style>
