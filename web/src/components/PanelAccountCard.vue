<script setup lang="ts">
// The panel's Account (panel build only, Settings › Account): this browser's sign-in to the agent.
// Another passkey for this browser's device (a second authenticator, a phone's), and signing out.
// The device list (Settings › This server › Devices) shows each device's passkeys.
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import Icon from '@beedywool/kit/components/Icon.vue';
import { toast, toastError } from '@beedywool/kit/lib/ui';
import { passkeysSupported, registerPasskey } from '@/lib/passkey';
import { signOut } from '@/lib/panelAuth';

const router = useRouter();
const addingKey = ref(false);
async function addPasskey() {
    addingKey.value = true;
    try {
        await registerPasskey();
        toast('Passkey added');
    } catch (e) {
        if (!(e instanceof DOMException && e.name === 'NotAllowedError')) toastError(e);
    } finally {
        addingKey.value = false;
    }
}
</script>

<template>
    <section class="card">
        <div class="card-head">
            <Icon name="person" />
            <h2>This browser</h2>
        </div>
        <div class="setting">
            <div class="grow">
                <div>Passkeys</div>
                <div class="muted small">
                    {{
                        passkeysSupported()
                            ? 'Add another one to sign in from a second authenticator or a phone.'
                            : 'This browser can’t create passkeys.'
                    }}
                </div>
            </div>
            <button
                class="btn btn-tonal st"
                type="button"
                :disabled="addingKey || !passkeysSupported()"
                @click="addPasskey"
            >
                <Icon name="key" :size="18" /> Add a passkey
            </button>
        </div>
        <div class="setting">
            <div class="grow">
                <div>Sign out</div>
                <div class="muted small">Coming back needs one of your passkeys.</div>
            </div>
            <button class="btn btn-outlined st" type="button" @click="signOut(router)">
                <Icon name="logout" :size="18" /> Sign out
            </button>
        </div>
    </section>
</template>

<style scoped>
.setting {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 14px 0;
    border-top: 1px solid var(--sch);
    flex-wrap: wrap;
}
.card-head + .setting {
    border-top: none;
    padding-top: 4px;
}
.setting > .grow {
    flex: 1 1 240px;
}
</style>
