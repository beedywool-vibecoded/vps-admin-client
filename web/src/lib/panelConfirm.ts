// The panel's confirmation API, on the kit's shared ConfirmDialog (lib/confirm.ts): confirm({ title,
// body, action, danger }) resolves true when the action is chosen. Kept because the views are the
// panel's, which ask this way (a whole title, a red button only when it destroys something).
import { confirmState } from '@beedywool/kit/lib/confirm';
import { kt } from '@beedywool/kit/lib/kitText';

export function confirm(req: { title: string; body: string; action: string; danger?: boolean }): Promise<boolean> {
    confirmState.resolve?.(false);
    return new Promise((resolve) => {
        Object.assign(confirmState, {
            open: true,
            title: req.title,
            text: req.body,
            action: req.action,
            cancel: kt('cancel'),
            danger: Boolean(req.danger),
            resolve,
        });
    });
}
