// Server-sent events through fetch: EventSource can't send the device token, so the client reads
// the same text/event-stream itself (the panel too: one stream reader for both builds). Same
// behaviour as an EventSource: named events with their data, and a reconnect after a dropped
// connection (unless the server answered an error).

export interface StreamHandlers {
    /** Every event: its name ("message" when unnamed) and its data (lines joined with \n) */
    event: (name: string, data: string) => void;
    /** The connection failed or the server refused it; `fatal` when retrying won't help */
    error?: (status: number, fatal: boolean) => void;
}

export interface StreamTarget {
    url: string;
    headers: Record<string, string>;
    /** The client's token needs no cookie ('omit'); the panel's session is one ('same-origin') */
    credentials?: RequestCredentials;
}

/** Parses one chunk of text/event-stream into events; keeps the unfinished tail in `state`. */
export function parseEvents(state: { buf: string }, chunk: string, emit: (name: string, data: string) => void) {
    state.buf += chunk.replace(/\r\n?/g, '\n');
    let end: number;
    while ((end = state.buf.indexOf('\n\n')) >= 0) {
        const block = state.buf.slice(0, end);
        state.buf = state.buf.slice(end + 2);
        let name = 'message';
        const data: string[] = [];
        for (const line of block.split('\n')) {
            if (!line || line.startsWith(':')) continue;
            const i = line.indexOf(':');
            const field = i < 0 ? line : line.slice(0, i);
            const value = i < 0 ? '' : line.slice(i + 1).replace(/^ /, '');
            if (field === 'event') name = value;
            else if (field === 'data') data.push(value);
        }
        if (data.length) emit(name, data.join('\n'));
    }
}

/** Opens the stream; the returned function closes it. Reconnects after 3 s, like EventSource. */
export function openStream(target: () => StreamTarget | null, on: StreamHandlers): () => void {
    let closed = false;
    let ctrl: AbortController | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;

    async function connect() {
        const t = target();
        if (closed || !t) return;
        ctrl = new AbortController();
        try {
            const res = await fetch(t.url, {
                headers: { ...t.headers, Accept: 'text/event-stream' },
                credentials: t.credentials ?? 'same-origin',
                signal: ctrl.signal,
                cache: 'no-store',
            });
            if (!res.ok || !res.body) {
                const fatal = res.status === 401 || res.status === 403 || res.status === 404;
                on.error?.(res.status, fatal);
                if (!fatal) retry = setTimeout(connect, 3000);
                return;
            }
            const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
            const state = { buf: '' };
            for (;;) {
                const { value, done } = await reader.read();
                if (done) break;
                parseEvents(state, value, on.event);
            }
        } catch {
            if (closed) return;
            on.error?.(0, false);
        }
        if (!closed) retry = setTimeout(connect, 3000);
    }

    void connect();
    return () => {
        closed = true;
        clearTimeout(retry);
        ctrl?.abort();
    };
}
