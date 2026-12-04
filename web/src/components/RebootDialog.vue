<script setup lang="ts">
import { serverTarget } from '@/lib/api';
// Typing the server name guards against rebooting the wrong one; then wait for the agent.
import { ref } from 'vue';
import M3Dialog from '@beedywool/kit/components/M3Dialog.vue';
import ShapeLoader from '@beedywool/kit/components/ShapeLoader.vue';
import { api } from '@/lib/api';
import { session } from '@/lib/session';
import { toast, toastError } from '@beedywool/kit/lib/ui';

const open = defineModel<boolean>({ required: true });
const typed = ref('');
const state = ref<'ask' | 'rebooting'>('ask');

async function reboot() {
    try {
        await api.reboot(typed.value.trim());
    } catch (e) {
        return toastError(e);
    }
    state.value = 'rebooting';
    await new Promise((r) => setTimeout(r, 15000));
    for (let i = 0; i < 90; i++) {
        try {
            const t = serverTarget('/api/health')!;
            const res = await fetch(t.url, { headers: t.headers, cache: 'no-store' });
            if (res.ok) {
                toast('The server is back online');
                state.value = 'ask';
                typed.value = '';
                open.value = false;
                return;
            }
        } catch {
            // still down
        }
        await new Promise((r) => setTimeout(r, 4000));
    }
    toast('No answer after 6 minutes. Check your hosting console.', true);
    state.value = 'ask';
}
</script>

<template>
    <M3Dialog v-model="open" title="Restart the server">
        <template v-if="state === 'ask'">
            <p class="muted" style="margin: 0">Everything stops for about a minute, then comes back.</p>
            <label class="tf"
                ><span class="lbl">Server name</span>
                <input
                    v-model="typed"
                    :placeholder="`Type ${session.host?.hostname ?? 'the server name'} to confirm`"
                    aria-label="Server name"
                    autocomplete="off"
                    spellcheck="false"
                />
            </label>
        </template>
        <p v-else class="muted" style="margin: 0">Rebooting… the panel reconnects as soon as the server answers.</p>
        <template #actions>
            <button class="btn btn-text st" type="button" :disabled="state === 'rebooting'" @click="open = false">
                Cancel
            </button>
            <button
                class="btn btn-danger st"
                type="button"
                :disabled="state === 'rebooting' || typed.trim() !== session.host?.hostname"
                :aria-busy="state === 'rebooting'"
                @click="reboot"
            >
                <ShapeLoader v-if="state === 'rebooting'" small label="Rebooting" />
                {{ state === 'rebooting' ? 'Rebooting…' : 'Restart now' }}
            </button>
        </template>
    </M3Dialog>
</template>
