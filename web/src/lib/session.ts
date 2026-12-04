import { reactive } from 'vue';
import { api, type Host, type Snapshot } from './api';
import { current, nameFromHost } from './servers';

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
    if (current.value) nameFromHost(current.value, s.host.hostname);
}
