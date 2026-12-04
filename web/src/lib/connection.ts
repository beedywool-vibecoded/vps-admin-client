// What a request carries in each build (lib/mode.ts). Pure, so node tests cover both modes; api.ts,
// appearance.ts and the streams read it through serverTarget() and request().
// - client: the server's own origin with its device token as a bearer, never a cookie (the agent
//   answers other origins only with a token, and never lets them use a panel session).
// - panel: this origin with the session cookie; every change carries X-VPS-Admin, which a cross-site
//   form can't set (the agent refuses a cookie-authenticated change without it: CSRF guard).

export interface Endpoint {
    /** Origin of the server ('' in the panel: this origin) */
    url: string;
    /** Device token (client only) */
    token: string;
}

export interface Connection {
    url: string;
    headers: Record<string, string>;
    credentials: RequestCredentials;
}

export const CSRF_HEADER = 'X-VPS-Admin';

const READS = new Set(['GET', 'HEAD']);

export function connection(panel: boolean, server: Endpoint, path: string, method = 'GET'): Connection {
    if (panel) {
        return {
            url: path,
            headers: READS.has(method.toUpperCase()) ? {} : { [CSRF_HEADER]: '1' },
            credentials: 'same-origin',
        };
    }
    return { url: server.url + path, headers: { Authorization: `Bearer ${server.token}` }, credentials: 'omit' };
}
