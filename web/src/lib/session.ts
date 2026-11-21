import { reactive } from 'vue';
import { api, type Host, type Snapshot } from './api';
import { current } from './servers';

export const session = reactive<{ host: Host | null; snapshot: Snapshot | null; version: string }>({
    host: null,
    snapshot: null,
    version: '',
});

export async function loadSystem() {
    const s = await api.system();
    session.host = s.host;
    session.snapshot = s.snapshot;
    session.version = s.version;
    // A server still named after its address takes its hostname
    const srv = current.value;
    if (srv && srv.name === new URL(srv.url).hostname && s.host.hostname) srv.name = s.host.hostname;
}
