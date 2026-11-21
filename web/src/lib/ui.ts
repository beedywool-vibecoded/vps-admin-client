// Shared snackbar, driven from any view.
import { confirmState } from './confirm';
import { reactive } from 'vue';
import { ApiError } from './api';

export const snackbar = reactive({
    text: '',
    error: false,
    id: 0,
    action: '',
    onAction: null as null | (() => void),
    sticky: false,
});

// sticky: stays until replaced (progress messages such as "Opening over Bluetooth")
export function toast(text: string, error = false, action?: { label: string; run: () => void }, sticky = false) {
    snackbar.text = text;
    snackbar.error = error;
    snackbar.action = action?.label ?? '';
    snackbar.onAction = action?.run ?? null;
    snackbar.sticky = sticky;
    snackbar.id++;
}

export function toastError(e: unknown) {
    toast(e instanceof ApiError || e instanceof Error ? e.message : String(e), true);
}

// The panel's confirmation API, on the shared ConfirmDialog (lib/confirm.ts): confirm({ title,
// body, action, danger }) resolves true when the action is chosen.
export function confirm(req: { title: string; body: string; action: string; danger?: boolean }): Promise<boolean> {
    confirmState.resolve?.(false);
    return new Promise((resolve) => {
        Object.assign(confirmState, {
            open: true,
            title: req.title,
            text: req.body,
            action: req.action,
            cancel: 'Cancel',
            danger: Boolean(req.danger),
            resolve,
        });
    });
}

/** Runs an action with a pending flag, a snackbar on success (`done`) and on failure. */
export async function run(pending: { value: boolean }, fn: () => Promise<unknown>, done?: string) {
    pending.value = true;
    try {
        await fn();
        if (done) toast(done);
    } catch (e) {
        toastError(e);
    } finally {
        pending.value = false;
    }
}
