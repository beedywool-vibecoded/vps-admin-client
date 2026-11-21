// Open or closed state of the collapsible cards, remembered per card id on this device.
// Open by default (a card can ask to start folded); storage that is missing or throws (private
// mode) just forgets.

import { APP } from '../app.ts';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const PREFIX = `${APP.id}.card.`;

function store(s?: Store | null): Store | null {
    if (s !== undefined) return s;
    try {
        return globalThis.localStorage ?? null;
    } catch {
        return null;
    }
}

export function loadOpen(id: string, s?: Store | null, fallback = true): boolean {
    try {
        const v = store(s)?.getItem(PREFIX + id);
        return v == null ? fallback : v !== '0';
    } catch {
        return fallback;
    }
}

// Only the state that differs from the card's default is stored
export function saveOpen(id: string, open: boolean, s?: Store | null, fallback = true): void {
    try {
        const st = store(s);
        if (!st) return;
        if (open === fallback) st.removeItem(PREFIX + id);
        else st.setItem(PREFIX + id, open ? '1' : '0');
    } catch {
        // the choice lasts for this visit
    }
}
