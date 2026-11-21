// Installation en PWA : enregistre le service worker et garde l'invitation d'installation
// du navigateur pour l'ouvrir depuis notre propre bouton.
import { ref } from 'vue';

interface InstallPrompt extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const canInstall = ref(false);
export const installed = ref(
    window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as { standalone?: boolean }).standalone === true
);
export const updateAvailable = ref(false);
export const updateChecking = ref(false);
export const updateMessage = ref('');
let registration: ServiceWorkerRegistration | null = null;
let watchedRegistration: ServiceWorkerRegistration | null = null;
let reloadOnControllerChange = false;

function watchRegistration(reg: ServiceWorkerRegistration) {
    registration = reg;
    updateAvailable.value = Boolean(reg.waiting);
    if (watchedRegistration === reg) return;
    watchedRegistration = reg;

    const watchInstalling = () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                updateAvailable.value = Boolean(reg.waiting);
                updateMessage.value = reg.waiting ? 'Update ready to install.' : 'Update installed.';
            }
        });
    };
    reg.addEventListener('updatefound', watchInstalling);
    watchInstalling();
}

// iOS n'a pas d'invitation : on explique « Partager › Sur l'écran d'accueil »
export const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

let deferred: InstallPrompt | null = null;

export function initPWA() {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferred = e as InstallPrompt;
        canInstall.value = true;
    });
    window.addEventListener('appinstalled', () => {
        installed.value = true;
        canInstall.value = false;
        deferred = null;
    });
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (reloadOnControllerChange) window.location.reload();
        });
        navigator.serviceWorker
            .register('/sw.js')
            .then((reg) => watchRegistration(reg))
            .catch(() => {
                updateMessage.value = 'Update check unavailable.';
            });
    } else {
        updateMessage.value = 'Updates are handled by the browser.';
    }
}

export async function checkForUpdate(): Promise<void> {
    if (!('serviceWorker' in navigator)) {
        updateMessage.value = 'Reload the page to check the version.';
        return;
    }
    updateChecking.value = true;
    try {
        const reg = registration ?? (await navigator.serviceWorker.getRegistration());
        if (!reg) {
            updateMessage.value = 'Reload the page. If needed, close and reopen the app.';
            return;
        }
        watchRegistration(reg);
        await reg.update();
        const installing = reg.installing;
        if (installing) {
            await new Promise<void>((resolve) => {
                if (installing.state === 'installed' || installing.state === 'redundant') return resolve();
                const onStateChange = () => {
                    if (installing.state !== 'installed' && installing.state !== 'redundant') return;
                    installing.removeEventListener('statechange', onStateChange);
                    resolve();
                };
                installing.addEventListener('statechange', onStateChange);
                setTimeout(() => {
                    installing.removeEventListener('statechange', onStateChange);
                    resolve();
                }, 10_000);
            });
        }
        updateAvailable.value = Boolean(reg.waiting);
        updateMessage.value = updateAvailable.value ? 'Update ready.' : 'You already have the latest version.';
    } catch {
        updateMessage.value = 'Check failed. Check your connection.';
    } finally {
        updateChecking.value = false;
    }
}

export async function applyUpdate(): Promise<void> {
    const reg = registration ?? (await navigator.serviceWorker.getRegistration());
    if (!reg?.waiting) {
        updateAvailable.value = false;
        updateMessage.value = 'No update ready. Reload the page.';
        return;
    }
    reloadOnControllerChange = true;
    updateMessage.value = 'Updating…';
    reg.waiting.postMessage({ type: 'SKIP_WAITING' });
}

export async function install(): Promise<boolean> {
    if (!deferred) return false;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    canInstall.value = false;
    return outcome === 'accepted';
}
