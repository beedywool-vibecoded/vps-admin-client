// App lock: a PIN (and optionally the device biometrics) in front of the whole app, kept in this
// browser only. It locks at start and after the app spent "Lock after" in the background.
// WebAuthn is only used as a local user check: the result gates the UI, nothing is sent anywhere.
import { APP } from '@/app';
import { reactive, ref } from 'vue';
import { afterFailure, hashPin, NO_LOCKOUT, verifyPin, waitLeft, type Lockout, type PinRecord } from './pin';

const KEY = `${APP.id}.applock`;
const FAILS = `${APP.id}.applock.fails`;

/** Seconds in the background before the PIN is asked again (0 to a day, to the second). */
export type LockAfter = number;

interface Stored {
    pin: PinRecord;
    length: number; // digits, so the screen tries the PIN once it is complete
    after: LockAfter;
    credential: string | null; // WebAuthn credential id (base64)
}

function read<T>(key: string): T | null {
    try {
        const v = localStorage.getItem(key);
        return v ? (JSON.parse(v) as T) : null;
    } catch {
        return null;
    }
}
function write(key: string, v: unknown) {
    try {
        if (v === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(v));
    } catch {
        // private window: the lock only lasts this page
    }
}

let stored = read<Stored>(KEY);

/** What Settings shows. */
export const appLock = reactive({
    enabled: Boolean(stored),
    after: Number.isFinite(stored?.after) ? Math.max(0, Math.min(86400, Math.round(stored!.after))) : 60,
    biometrics: Boolean(stored?.credential),
});

/** true: only the PIN screen is rendered. */
export const appLocked = ref(Boolean(stored));
export const lockout = ref<Lockout>(read<Lockout>(FAILS) ?? NO_LOCKOUT);

function save(s: Stored | null) {
    stored = s;
    write(KEY, s);
    appLock.enabled = Boolean(s);
    appLock.after = (s?.after ?? 60) as LockAfter;
    appLock.biometrics = Boolean(s?.credential);
}

export async function setPin(pin: string) {
    const rec = await hashPin(pin);
    save({ pin: rec, length: pin.length, after: stored?.after ?? 60, credential: stored?.credential ?? null });
    resetFails();
}

export function removePin() {
    save(null);
    resetFails();
    appLocked.value = false;
}

/** Forgot PIN: the PIN goes, but the screen stays until the page is left (sign-out follows). */
export function forgetPin() {
    save(null);
    resetFails();
}

export const pinLength = () => stored?.length ?? 0;

export function setLockAfter(after: LockAfter) {
    if (stored) save({ ...stored, after });
}

function resetFails() {
    lockout.value = NO_LOCKOUT;
    write(FAILS, null);
}

export const waitMs = (now = Date.now()) => waitLeft(lockout.value, now);

/** 'ok' unlocks; 'wrong' counts a failure; 'wait' while a wait is running. */
export async function tryPin(pin: string): Promise<'ok' | 'wrong' | 'wait'> {
    if (!stored) {
        appLocked.value = false;
        return 'ok';
    }
    if (waitMs() > 0) return 'wait';
    if (await verifyPin(pin, stored.pin)) {
        resetFails();
        appLocked.value = false;
        return 'ok';
    }
    lockout.value = afterFailure(lockout.value, Date.now());
    write(FAILS, lockout.value);
    return 'wrong';
}

export function lockNow() {
    if (stored) appLocked.value = true;
}

// --- Biometrics (WebAuthn platform authenticator) ---
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export const biometricsAvailable = ref(false);
async function probe() {
    try {
        biometricsAvailable.value = Boolean(
            window.isSecureContext &&
            window.PublicKeyCredential &&
            (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
        );
    } catch {
        biometricsAvailable.value = false;
    }
}

export async function enableBiometrics(): Promise<boolean> {
    if (!stored) return false;
    const cred = (await navigator.credentials.create({
        publicKey: {
            challenge: random(32),
            rp: { name: 'Lock' },
            user: { id: random(16), name: 'Lock', displayName: 'Lock' },
            pubKeyCredParams: [
                { type: 'public-key', alg: -7 },
                { type: 'public-key', alg: -257 },
            ],
            authenticatorSelection: {
                authenticatorAttachment: 'platform',
                userVerification: 'required',
                residentKey: 'discouraged',
            },
            attestation: 'none',
            timeout: 60_000,
        },
    })) as PublicKeyCredential | null;
    if (!cred) return false;
    save({ ...stored, credential: b64(cred.rawId) });
    return true;
}

export function disableBiometrics() {
    if (stored) save({ ...stored, credential: null });
}

/** Asks the device to check the user (fingerprint, face, screen lock). */
export async function unlockWithBiometrics(): Promise<boolean> {
    if (!stored?.credential) return false;
    try {
        const got = await navigator.credentials.get({
            publicKey: {
                challenge: random(32),
                allowCredentials: [{ type: 'public-key', id: unb64(stored.credential) }],
                userVerification: 'required',
                timeout: 60_000,
            },
        });
        if (!got) return false;
        resetFails();
        appLocked.value = false;
        return true;
    } catch {
        return false;
    }
}

// --- Background timer ---
let hiddenAt = 0;
export function initAppLock() {
    void probe();
    document.title = 'Lock';
    document.addEventListener('visibilitychange', () => {
        if (!stored) return;
        if (document.hidden) {
            hiddenAt = Date.now();
            if (stored.after === 0) appLocked.value = true;
        } else if (hiddenAt && Date.now() - hiddenAt >= stored.after * 1000) {
            appLocked.value = true;
        }
    });
    // Another tab changed the lock
    window.addEventListener('storage', (e) => {
        if (e.key !== KEY) return;
        stored = read<Stored>(KEY);
        save(stored);
    });
}
