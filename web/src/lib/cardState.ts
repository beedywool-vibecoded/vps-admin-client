// Open or closed state of the collapsible cards, remembered per card id on this device.
// Open by default; storage that is missing or throws (private mode) just forgets.

import { APP } from '../app.ts'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const PREFIX = `${APP.id}.card.`

function store(s?: Store | null): Store | null {
  if (s !== undefined) return s
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function loadOpen(id: string, s?: Store | null): boolean {
  try {
    return store(s)?.getItem(PREFIX + id) !== '0'
  } catch {
    return true
  }
}

// Only the closed state is stored: open is the default
export function saveOpen(id: string, open: boolean, s?: Store | null): void {
  try {
    const st = store(s)
    if (!st) return
    if (open) st.removeItem(PREFIX + id)
    else st.setItem(PREFIX + id, '0')
  } catch {
    // the choice lasts for this visit
  }
}
