// The panel's sign-in state (panel build only): one check of /api/auth/state per load, before the
// first page; a 401 later, a sign-out or removing this browser sends the user back to /login.
import type { RouteLocationNormalized, RouteLocationRaw, Router } from 'vue-router';
import { api } from './api';

let checked = false;

/** The router's guard: the panel's pages need a full session (a passkey sign-in). */
export async function requireSession(to: RouteLocationNormalized): Promise<true | RouteLocationRaw> {
    if (to.meta.public || checked) return true;
    try {
        const st = await api.authState();
        if (st.scope !== 'full') return { name: 'login', query: to.fullPath !== '/' ? { next: to.fullPath } : {} };
        checked = true;
        return true;
    } catch {
        return { name: 'login' };
    }
}

/** The next navigation checks the session again (signed in, signed out, or the session ended). */
export function resetAuthCheck() {
    checked = false;
}

/** Back to the sign-in page, e.g. on a 401 */
export function toLogin(router: Router) {
    resetAuthCheck();
    if (router.currentRoute.value.name !== 'login') void router.replace({ name: 'login' });
}

export async function signOut(router: Router) {
    await api.logout().catch(() => {});
    toLogin(router);
}
