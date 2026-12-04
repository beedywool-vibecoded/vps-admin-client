<script setup lang="ts">
// The panel's sign-in (panel build only): a passkey when this server has one for this browser,
// otherwise pair the browser with the code from `sudo vps-admin pair`, then save a passkey. The
// session is a cookie the agent sets; nothing is kept in the browser. Laid out like the client's
// first pairing (AddServerView).
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppMark from '@beedywool/kit/components/AppMark.vue';
import Icon from '@beedywool/kit/components/Icon.vue';
import ShapeLoader from '@beedywool/kit/components/ShapeLoader.vue';
import { api, ApiError, type AuthState } from '@/lib/api';
import { loginWithPasskey, passkeysSupported, registerPasskey } from '@/lib/passkey';
import { resetAuthCheck } from '@/lib/panelAuth';
import { APP } from '@/app';

const route = useRoute();
const router = useRouter();

const state = ref<AuthState | null>(null);
const step = ref<'loading' | 'signin' | 'pair' | 'enroll'>('loading');
const code = ref('');
const owner = ref('');
const device = ref(guessDevice());
const busy = ref(false);
const error = ref('');

// "Chrome on Android": what the server lists in its devices
function guessDevice(): string {
    const ua = navigator.userAgent;
    const browser = /Firefox\//.test(ua)
        ? 'Firefox'
        : /Edg\//.test(ua)
          ? 'Edge'
          : /Chrome\//.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Browser';
    const os = /Android/.test(ua)
        ? 'Android'
        : /iPhone|iPad/.test(ua)
          ? 'iOS'
          : /Mac OS/.test(ua)
            ? 'macOS'
            : /Windows/.test(ua)
              ? 'Windows'
              : /Linux/.test(ua)
                ? 'Linux'
                : '';
    return os ? `${browser} on ${os}` : browser;
}

// Chrome on Android tells the phone model through client hints: "Chrome on Pixel 10 Pro Fold".
type UAData = { getHighEntropyValues(h: string[]): Promise<{ model?: string }> };
async function refineDevice() {
    const data = (navigator as Navigator & { userAgentData?: UAData }).userAgentData;
    if (!data) return;
    try {
        const { model } = await data.getHighEntropyValues(['model']);
        if (model && device.value === guessDevice()) device.value = `${device.value.split(' on ')[0]} on ${model}`;
    } catch {
        // no hints: the generic name stays
    }
}

const canPasskey = computed(() => passkeysSupported() && (state.value?.secureOrigin ?? false));
const ready = computed(() => code.value.length === 11 && owner.value.trim() && device.value.trim());

async function refresh() {
    state.value = await api.authState();
    if (state.value.scope === 'full') return done();
    if (state.value.scope === 'enroll') step.value = 'enroll';
    else step.value = state.value.hasPasskeys ? 'signin' : 'pair';
}

function done() {
    resetAuthCheck();
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : '/';
    void router.replace(next);
}

// XXX-XXX-XXX as it's typed, like the code the server prints
function onCode(e: Event) {
    const raw = (e.target as HTMLInputElement).value
        .toUpperCase()
        .replace(/[^23456789ABCDEFGHJKMNPQRSTUVWXYZ]/g, '')
        .slice(0, 9);
    code.value = raw.replace(/(.{3})(?=.)/g, '$1-');
}

function message(e: unknown): string {
    if (e instanceof ApiError) {
        if (e.code === 'bad_code')
            return 'This code is wrong, expired or already used. Run sudo vps-admin pair for a new one.';
        if (e.code === 'rate_limited') return 'Too many attempts. Wait a few minutes.';
        if (e.code === 'passkey_rejected') return 'The passkey was not accepted. Try again, or pair with a code.';
        return e.message;
    }
    if (e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return 'Cancelled.';
    return e instanceof Error ? e.message : String(e);
}

async function attempt(fn: () => Promise<void>) {
    busy.value = true;
    error.value = '';
    try {
        await fn();
    } catch (e) {
        error.value = message(e);
    } finally {
        busy.value = false;
    }
}

const pair = () =>
    attempt(async () => {
        await api.pair(code.value, device.value.trim(), owner.value.trim());
        await refresh();
    });
const enroll = () =>
    attempt(async () => {
        await registerPasskey();
        done();
    });
const signin = () =>
    attempt(async () => {
        await loginWithPasskey();
        done();
    });
function go(s: 'signin' | 'pair') {
    step.value = s;
    error.value = '';
}

onMounted(() => {
    void refineDevice();
    void attempt(refresh);
});
</script>

<template>
    <main class="login">
        <section class="card panel" aria-live="polite">
            <AppMark :size="72" />
            <h1>{{ APP.brand }}</h1>

            <p v-if="state && !state.secureOrigin" class="notice small" role="alert">
                <Icon name="alert" :size="18" />
                <span>
                    This panel isn't served over HTTPS, so passkeys can't work. Put it behind a reverse proxy with TLS
                    and set <code>public_url</code> in <code>/etc/vps-admin/config.json</code>.
                </span>
            </p>

            <p v-if="step === 'loading'" class="muted connect"><ShapeLoader small label="Connecting" /> Connecting…</p>

            <template v-else-if="step === 'signin'">
                <h2>Welcome back</h2>
                <p class="muted">Sign in with the passkey you created on this server.</p>
                <div class="form">
                    <button
                        class="btn btn-filled btn-lg st"
                        type="button"
                        :disabled="busy || !canPasskey"
                        @click="signin"
                    >
                        <ShapeLoader v-if="busy" small label="Signing in" /><Icon v-else name="key" :size="20" />
                        Sign in with a passkey
                    </button>
                    <button class="btn btn-text st" type="button" @click="go('pair')">Pair with a code instead</button>
                </div>
            </template>

            <template v-else-if="step === 'pair'">
                <h2>Pair this browser</h2>
                <p class="muted">
                    On the server, run <code>sudo vps-admin pair</code> and type the code it shows. It works once, for
                    10 minutes.
                </p>
                <form class="form" @submit.prevent="pair">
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
                    <button type="submit" class="btn btn-filled btn-lg st" :disabled="!ready || busy">
                        <ShapeLoader v-if="busy" small label="Pairing" /><Icon v-else name="link" :size="20" />
                        {{ busy ? 'Pairing…' : 'Pair' }}
                    </button>
                    <button v-if="state?.hasPasskeys" class="btn btn-text st" type="button" @click="go('signin')">
                        I already have a passkey
                    </button>
                </form>
            </template>

            <template v-else>
                <h2>Create your passkey</h2>
                <p class="muted">Paired. Now save a passkey: it's how you sign in from now on.</p>
                <div class="form">
                    <button
                        class="btn btn-filled btn-lg st"
                        type="button"
                        :disabled="busy || !canPasskey"
                        @click="enroll"
                    >
                        <ShapeLoader v-if="busy" small label="Saving" /><Icon v-else name="key" :size="20" />
                        Create a passkey
                    </button>
                </div>
            </template>

            <p v-if="error" class="notice small" role="alert"><Icon name="alert" :size="18" /> {{ error }}</p>
        </section>
    </main>
</template>

<style scoped>
.login {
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
.connect {
    display: flex;
    align-items: center;
    gap: 10px;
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
    width: 100%;
    padding: 10px 14px;
    border-radius: 12px;
    background: var(--ec);
    color: var(--on-ec);
    text-align: left;
}
</style>
