// The client's part of the kit's jump scan and alignment check (node_modules/@beedywool/kit/tools): the
// pages to play and the toolbars to measure. Run against the built client (cd web && bun run build &&
// bunx --bun vite preview --port 8080, or the Caddy container):
//   bun run jumpscan -- http://localhost:8080 [--only overview,settings-servers]
//   bun run aligncheck -- http://localhost:8080
// No real VPS Admin server is ever reached: one fake server (https://demo.invalid, a fake token) is
// paired in a fresh profile and answered from the fixtures below; every other origin is aborted.
const now = Date.now();
const iso = (msAgo) => new Date(now - msAgo).toISOString();
const host = {
    hostname: 'paris-demo',
    os: 'Debian 13',
    kernel: '6.12.0',
    arch: 'amd64',
    cpuModel: 'Demo CPU',
    cores: 4,
};
const snapshot = {
    time: iso(0),
    uptime: 864000 * 1.7,
    cpu: 23.4,
    load: [0.42, 0.38, 0.31],
    memTotal: 8 * 2 ** 30,
    memUsed: 3.1 * 2 ** 30,
    swapTotal: 2 ** 30,
    swapUsed: 0.1 * 2 ** 30,
    netRx: 120000,
    netTx: 54000,
    disks: [{ mount: '/', fs: 'ext4', total: 80 * 2 ** 30, used: 31 * 2 ** 30 }],
};
const points = Array.from({ length: 60 }, (_, i) => ({
    t: now - (60 - i) * 60000,
    cpu: 15 + 10 * Math.sin(i / 6),
    mem: 38 + 3 * Math.cos(i / 9),
    rx: 100000 + 40000 * Math.sin(i / 4),
    tx: 50000,
    load: 0.4,
}));
const containers = [
    ['a1', 'launcher', 'ghcr.io/demo/launcher:latest', 'launcher'],
    ['a2', 'stash-web', 'ghcr.io/demo/stash:1.4', 'stash'],
    ['a3', 'stash-db', 'postgres:17', 'stash'],
    ['a4', 'press', 'ghcr.io/demo/press:2.0', 'press'],
].map(([id, name, image, project]) => ({
    id,
    name,
    image,
    state: 'running',
    status: 'Up 3 days',
    created: iso(3 * 86400000),
    ports: [{ privatePort: 8080, publicPort: 8080, type: 'tcp', ip: '127.0.0.1' }],
    project,
    exposed: false,
}));
export const FIXTURES = {
    '/api/auth/state': { paired: true, hasPasskeys: false, scope: 'full', rpId: 'demo.invalid', secureOrigin: true },
    '/api/system': { host, snapshot, version: '0.9.2' },
    '/api/system/history': { span: '1h', points },
    '/api/appearance': { background: false, opacity: 0.35, version: '1', groupIcons: {}, groupTitles: {} },
    '/api/services': {
        services: ['caddy', 'docker', 'ssh', 'vps-admin', 'fail2ban'].map((n) => ({
            name: `${n}.service`,
            description: `${n} daemon`,
            load: 'loaded',
            active: 'active',
            sub: 'running',
            enabled: 'enabled',
        })),
    },
    '/api/docker/containers': { containers },
    '/api/docker/stats': {
        stats: containers.map((c, i) => ({
            id: c.id,
            cpu: 1 + i,
            memUsed: (100 + 40 * i) * 2 ** 20,
            memLimit: 8 * 2 ** 30,
        })),
    },
    '/api/docker/restart': { policies: {} },
    '/api/security': {
        score: 86,
        checked: iso(3600000),
        checks: [
            {
                id: 'ssh-root',
                group: 'ssh',
                title: 'Root login over SSH is off',
                status: 'ok',
                detail: 'PermitRootLogin no',
            },
            {
                id: 'ssh-pass',
                group: 'ssh',
                title: 'Password login over SSH is off',
                status: 'ok',
                detail: 'PasswordAuthentication no',
            },
            { id: 'fw', group: 'network', title: 'Firewall is on', status: 'ok', detail: 'ufw active' },
            {
                id: 'upd',
                group: 'updates',
                title: 'Security updates pending',
                status: 'warn',
                detail: '3 packages',
                fix: 'apt upgrade',
            },
        ],
        ports: [
            { proto: 'tcp', addr: '0.0.0.0', port: 443, process: 'caddy', public: true },
            { proto: 'tcp', addr: '0.0.0.0', port: 22, process: 'sshd', public: true },
        ],
    },
    '/api/update': {
        current: '0.9.2',
        available: false,
        checkedAt: iso(7200000),
        running: false,
        auto: true,
        repo: 'demo/vps-admin',
        defaultRepo: 'demo/vps-admin',
        prerelease: false,
    },
    '/api/alerts': { enabled: false, webhook: '', disk: 90 },
    '/api/scripts': { scripts: [], runs: [], dir: '/opt/scripts' },
    '/api/apps': { apps: [], domains: true },
    '/api/devices': {
        devices: [
            {
                id: 'd1',
                name: 'Chrome on Pixel 9',
                owner: 'Alex',
                kind: 'app',
                createdAt: iso(30 * 86400000),
                lastSeenAt: iso(60000),
                passkeys: 0,
            },
        ],
        current: 'd1',
    },
    '/api/audit': {
        entries: [{ id: 1, at: iso(3600000), device: 'Chrome on Pixel 9', action: 'auth.pair', ok: true }],
    },
    '/api/system/environment': {
        environment: {
            caddy: { installed: true, running: true, version: '2.10.0' },
            nginx: { installed: false, running: false },
            certbot: { installed: false, running: false },
            traefik: false,
            wireguard: [],
            zerotier: [],
            ufw: 'active',
            nftables: false,
            docker: '28.3.0',
            checked: iso(60000),
        },
        panel: { url: 'https://admin.demo.invalid', webhookUrl: '', access: 'public' },
        sites: true,
    },
};

const SERVER = { id: 'demo1', url: 'https://demo.invalid', name: 'Paris', token: 'vpsa_fake', added: 1 };

async function offline(ctx, BASE) {
    const origin = new URL(BASE).origin;
    await ctx.addInitScript((server) => {
        if (localStorage.getItem('vpsadmin.servers.v1')) return;
        localStorage.setItem('vpsadmin.servers.v1', JSON.stringify([server]));
        localStorage.setItem('vpsadmin.server', JSON.stringify(server.id));
    }, SERVER);
    await ctx.route('**/*', (route) => {
        const req = route.request();
        const url = new URL(req.url());
        if (url.origin === origin) return route.continue();
        if (url.hostname !== 'demo.invalid') return route.abort();
        const cors = {
            'access-control-allow-origin': '*',
            'access-control-allow-headers': '*',
            'access-control-allow-methods': '*',
        };
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        if (url.pathname === '/api/system/stream')
            return route.fulfill({
                status: 200,
                headers: { ...cors, 'content-type': 'text/event-stream' },
                body: `data: ${JSON.stringify(FIXTURES['/api/system'].snapshot)}\n\n`,
            });
        const answer = FIXTURES[url.pathname];
        return route.fulfill({
            status: answer ? 200 : 404,
            headers: cors,
            contentType: 'application/json',
            body: JSON.stringify(answer ?? { error: 'not_found', message: 'Not in the fixtures.' }),
        });
    });
}

const scroll = (settle) => async (p) => p.mouse.wheel(0, 1600).then(() => settle(p));
const PAGES = [
    '/',
    '/containers',
    '/services',
    '/security',
    '/updates',
    '/settings',
    '/settings/servers',
    '/settings/server',
];

export default {
    port: 8080,

    jumpscan: ({ BASE, settle }) => ({
        context: (ctx) => offline(ctx, BASE),
        scenarios: PAGES.map((path) => ({
            name: path.slice(1).replaceAll('/', '-') || 'overview',
            path,
            run: scroll(settle),
        })),
    }),

    aligncheck: ({ BASE }) => ({
        prepare: (p) => offline(p.context(), BASE).then(() => ({})),
        pages: PAGES,
        toolbars: ['.card-head', '.page-title'],
        componentDialogs: [],
    }),
};
