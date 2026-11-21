<script setup lang="ts">
// App lock settings: PIN, how long the app may stay in the background, device biometrics.
// Used in Settings and from the keyholder link page.
import { APP } from '@/app';
import CustomChoice from './CustomChoice.vue';
import { ref } from 'vue';
import Icon from './Icon.vue';
import M3Switch from './M3Switch.vue';
import SetPinDialog from './SetPinDialog.vue';
import { confirmDelete } from '@/lib/confirm';
import {
    appLock,
    biometricsAvailable,
    disableBiometrics,
    enableBiometrics,
    lockNow,
    removePin,
    setLockAfter,
    type LockAfter,
} from '@/lib/applock';
import { toast } from '@/lib/ui';

const pinOpen = ref(false);
const AFTER: { s: LockAfter; label: string }[] = [
    { s: 0, label: 'Immediately' },
    { s: 60, label: '1 min' },
    { s: 300, label: '5 min' },
    { s: 900, label: '15 min' },
];

async function remove() {
    if (!(await confirmDelete('the app lock', `${APP.name} opens without a PIN on this device.`, 'Turn off'))) return;
    removePin();
    toast('App lock off.');
}

async function setBiometrics(on: boolean) {
    if (!on) {
        disableBiometrics();
        return;
    }
    try {
        if (await enableBiometrics()) toast('Biometrics on.');
    } catch {
        toast('Biometrics could not be set up on this device.', true);
    }
}
</script>

<template>
    <div class="applock">
        <div class="setting">
            <div class="grow">
                <div>PIN</div>
                <div class="muted small">
                    {{
                        appLock.enabled
                            ? `Asked when ${APP.name} opens and after it was in the background.`
                            : `Hides ${APP.name} behind a PIN on this device.`
                    }}
                </div>
            </div>
            <template v-if="appLock.enabled">
                <button type="button" class="btn btn-tonal st" @click="pinOpen = true">
                    <Icon name="pin" :size="18" /> Change PIN
                </button>
                <button type="button" class="btn btn-text st" @click="remove">Turn off</button>
            </template>
            <button v-else type="button" class="btn btn-filled st" @click="pinOpen = true">
                <Icon name="pin" :size="18" /> Set a PIN
            </button>
        </div>
        <div class="setting col">
            <div>
                <div>Lock after</div>
                <div class="muted small">Time away before the PIN is asked</div>
            </div>
            <div class="segmented" role="radiogroup" aria-label="Lock after">
                <button
                    v-for="a in AFTER"
                    :key="a.s"
                    type="button"
                    role="radio"
                    class="st"
                    :class="{ on: appLock.after === a.s }"
                    :aria-checked="appLock.after === a.s"
                    :disabled="!appLock.enabled"
                    @click="setLockAfter(a.s)"
                >
                    {{ a.label }}
                </button>
                <CustomChoice
                    :model-value="appLock.after"
                    :presets="AFTER.map((a) => a.s)"
                    unit="s"
                    :min="1"
                    :max="86400"
                    title="Lock after"
                    :disabled="!appLock.enabled"
                    @update:model-value="(s) => s !== null && setLockAfter(s)"
                />
            </div>
        </div>
        <label v-if="biometricsAvailable" class="sw st" :class="{ off: !appLock.enabled }">
            <Icon name="fingerprint" :size="22" />
            <span class="grow">
                <span class="t">Unlock with biometrics</span>
                <span class="muted small">Fingerprint, face or screen lock</span>
            </span>
            <M3Switch
                :model-value="appLock.biometrics"
                label="Unlock with biometrics"
                :disabled="!appLock.enabled"
                @update:model-value="setBiometrics"
            />
        </label>
        <div v-if="appLock.enabled" class="setting">
            <div class="grow">
                <div>Lock now</div>
                <div class="muted small">Hide Lock right away</div>
            </div>
            <button type="button" class="btn btn-tonal st" @click="lockNow">
                <Icon name="lock" :size="18" /> Lock now
            </button>
        </div>
        <SetPinDialog v-model="pinOpen" :change="appLock.enabled" />
    </div>
</template>

<style scoped>
.setting {
    display: flex;
    align-items: center;
    gap: 12px 16px;
    padding: 14px 0;
    border-top: 1px solid var(--sch);
    flex-wrap: wrap;
}
.setting:first-child {
    border-top: none;
    padding-top: 4px;
}
.setting.col {
    flex-direction: column;
    align-items: stretch;
}
.setting > .grow {
    flex: 1 1 240px;
}
.sw {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 64px;
    margin: 4px 0 10px;
    padding: 10px 16px;
    border-radius: 16px;
    background: var(--sch);
    color: var(--on-sv);
    cursor: pointer;
}
.sw.off {
    opacity: 0.6;
    cursor: default;
}
.sw .grow {
    flex: 1;
    min-width: 0;
}
.sw .grow > * {
    display: block;
}
.t {
    color: var(--on-surface);
    font-size: 15px;
}
</style>
