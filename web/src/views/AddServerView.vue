<script setup lang="ts">
// Pairs this phone with a server: its address, the code from `sudo vps-admin pair`, the name of the
// person (the other admins see who uses each device) and of this device. The token the server
// gives back stays on the phone (lib/servers.ts). First screen when no server is paired yet.
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppMark from '@beedywool/kit/components/AppMark.vue';
import Icon from '@beedywool/kit/components/Icon.vue';
import ShapeLoader from '@beedywool/kit/components/ShapeLoader.vue';
import { pairServer } from '@/lib/api';
import { addServer, normalizeUrl, servers } from '@/lib/servers';
import { toast } from '@beedywool/kit/lib/ui';
import { APP } from '@/app';

const router = useRouter();
const first = computed(() => servers.list.length === 0);

const OWNER = `${APP.id}.owner`;
const DEVICE = `${APP.id}.device`;
const saved = (k: string) => {
    try {
        return localStorage.getItem(k) ?? '';
    } catch {
        return '';
    }
};
// "Chrome on Pixel 9": what the server lists in its paired devices
function guessDevice(): string {
    const ua = navigator.userAgent;
    const browser = /Edg\//.test(ua)
        ? 'Edge'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Chrome\//.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Browser';
    const os = /Android/.test(ua)
        ? 'Android'
        : /iPhone/.test(ua)
          ? 'iPhone'
          : /iPad/.test(ua)
            ? 'iPad'
            : /Mac OS/.test(ua)
              ? 'Mac'
              : /Windows/.test(ua)
                ? 'Windows'
                : 'Linux';
    return `${browser} on ${os}`;
}

const url = ref('');
const code = ref('');
const owner = ref(saved(OWNER));
const device = ref(saved(DEVICE) || guessDevice());
const busy = ref(false);
const error = ref('');

// XXX-XXX-XXX as it's typed, like the code the server prints
function onCode(e: Event) {
    const raw = (e.target as HTMLInputElement).value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 9);
    code.value = raw.replace(/(.{3})(?=.)/g, '$1-');
}

// A host with an optional scheme and port (localhost too, for a dev agent)
const ready = computed(
    () =>
        /^(https?:\/\/)?[a-z0-9.-]+(:\d+)?\/?$/i.test(url.value.trim()) &&
        code.value.replace(/-/g, '').length >= 6 &&
        owner.value.trim() &&
        device.value.trim()
);

async function pair() {
    if (!ready.value || busy.value) return;
    busy.value = true;
    error.value = '';
    try {
        const base = normalizeUrl(url.value);
        const token = await pairServer(base, code.value, device.value.trim(), owner.value.trim());
        try {
            localStorage.setItem(OWNER, owner.value.trim());
            localStorage.setItem(DEVICE, device.value.trim());
        } catch {
            /* remembered for this visit only */
        }
        const s = addServer(base, token);
        toast(`${s.name} added`);
        void router.replace('/');
    } catch (e) {
        error.value = e instanceof Error ? e.message : String(e);
    } finally {
        busy.value = false;
    }
}
</script>

<template>
    <main class="add" :class="{ first }">
        <section class="card panel">
            <AppMark :size="first ? 72 : 56" />
            <h1 v-if="first">{{ APP.brand }}</h1>
            <h2 v-else>Add a server</h2>
            <p class="muted">On the server, run <code>sudo vps-admin pair</code> and type the code it shows.</p>

            <form class="form" @submit.prevent="pair">
                <label class="tf">
                    <span class="lbl">Server address</span>
                    <input
                        v-model="url"
                        type="url"
                        inputmode="url"
                        autocomplete="url"
                        placeholder="admin.example.com"
                        autocapitalize="off"
                        spellcheck="false"
                        required
                    />
                </label>
                <label class="tf">
                    <span class="lbl">Pairing code</span>
                    <input
                        :value="code"
                        inputmode="text"
                        autocomplete="one-time-code"
                        autocapitalize="characters"
                        placeholder="XXX-XXX-XXX"
                        spellcheck="false"
                        required
                        @input="onCode"
                    />
                </label>
                <div class="tiles">
                    <label class="tf">
                        <span class="lbl">Your name</span>
                        <input
                            v-model="owner"
                            autocomplete="name"
                            placeholder="Seen by the other admins"
                            maxlength="60"
                            required
                        />
                    </label>
                    <label class="tf">
                        <span class="lbl">This device</span>
                        <input v-model="device" maxlength="60" required />
                    </label>
                </div>
                <p v-if="error" class="notice small" role="alert"><Icon name="alert" :size="18" /> {{ error }}</p>
                <div class="actions">
                    <button v-if="!first" type="button" class="btn btn-text st" @click="router.back()">Cancel</button>
                    <button
                        type="submit"
                        class="btn btn-filled st"
                        :class="{ 'btn-lg': first }"
                        :disabled="!ready || busy"
                    >
                        <ShapeLoader v-if="busy" small label="Pairing" /><Icon v-else name="link" :size="20" />
                        {{ busy ? 'Pairing…' : 'Pair server' }}
                    </button>
                </div>
            </form>
        </section>
    </main>
</template>

<style scoped>
.add.first {
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: 16px;
}
.panel {
    width: min(520px, 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding: 32px 24px 24px;
    text-align: center;
}
.add:not(.first) .panel {
    margin: 0 auto;
}
h1 {
    font-size: 32px;
    letter-spacing: 0.08em;
}
.panel > p {
    margin: 0;
}
code {
    padding: 1px 6px;
    border-radius: 6px;
    background: var(--sch);
    font-size: 13px;
    white-space: nowrap;
}
.form {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 12px;
    text-align: left;
}
.notice {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    margin: 0;
    padding: 10px 14px;
    border-radius: 12px;
    background: var(--ec);
    color: var(--on-ec);
}
.actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    flex-wrap: wrap;
}
.actions .btn-filled {
    flex: 1 1 200px;
}
</style>
