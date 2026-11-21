// Confirmation avant toute suppression : un seul dialogue partagé (ConfirmDialog dans App.vue).
//   if (!(await confirmDelete('this trip', 'Its flights, stays and lists go with it.'))) return
import { reactive } from 'vue';

export const confirmState = reactive({
    open: false,
    title: '',
    text: '',
    action: 'Delete',
    cancel: 'Cancel',
    danger: true,
    resolve: null as null | ((ok: boolean) => void),
});

export function confirmDelete(what: string, text = "This can't be undone.", action = 'Delete'): Promise<boolean> {
    // Une demande déjà ouverte est refusée : une seule à la fois
    confirmState.resolve?.(false);
    return new Promise((resolve) => {
        Object.assign(confirmState, {
            open: true,
            title: `${action} ${what}?`,
            text,
            action,
            cancel: 'Cancel',
            danger: true,
            resolve,
        });
    });
}

// Confirmation d'une action qui n'efface rien (bouton normal, pas rouge)
export function confirmAction(title: string, text: string, action: string, cancel = 'Cancel'): Promise<boolean> {
    confirmState.resolve?.(false);
    return new Promise((resolve) => {
        Object.assign(confirmState, { open: true, title, text, action, cancel, danger: false, resolve });
    });
}

export function answerConfirm(ok: boolean) {
    const r = confirmState.resolve;
    confirmState.resolve = null;
    confirmState.open = false;
    r?.(ok);
}
