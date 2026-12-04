<script setup lang="ts">
// How an app is reached, limited to what the server has: public domain via the proxy,
// VPN-only, Tailscale, or 127.0.0.1.
import { computed, onMounted, ref } from 'vue';
import M3Select from '@beedywool/kit/components/M3Select.vue';
import Icon from '@beedywool/kit/components/Icon.vue';
import { api, type AccessMode, type ServerSetup } from '@/lib/api';

const access = defineModel<AccessMode>('access', { required: true });
const domain = defineModel<string>('domain', { required: true });
const allow = defineModel<string>('allow', { required: true });
defineProps<{ tsPort?: number }>();

const setup = ref<ServerSetup | null>(null);
onMounted(async () => {
    try {
        setup.value = await api.environment();
    } catch {
        // offer every mode; the server still checks
    }
});

const env = computed(() => setup.value?.environment);
const proxy = computed(() => {
    const e = env.value;
    if (!e) return '';
    if (e.caddy.installed && setup.value?.sites) return 'Caddy, with automatic HTTPS';
    if (e.nginx.installed && setup.value?.sites)
        return e.certbot.installed ? 'nginx, HTTPS by certbot' : 'nginx (install certbot for HTTPS)';
    return '';
});
// Networks of the VPN links found here, offered in one tap.
const vpnNets = computed(() => {
    const e = env.value;
    if (!e) return [];
    const out: { label: string; cidr: string }[] = [];
    for (const l of [...e.wireguard, ...e.zerotier])
        for (const a of l.addresses) if (a.includes('.')) out.push({ label: `${l.name} ${a}`, cidr: a });
    if (e.tailscale?.running) out.push({ label: 'Tailscale 100.64.0.0/10', cidr: '100.64.0.0/10' });
    return out;
});
function addNet(cidr: string) {
    const list = allow.value.split(/[\s,]+/).filter(Boolean);
    if (!list.includes(cidr)) allow.value = [...list, cidr].join(', ');
}

const options = computed(() => {
    const e = env.value;
    const ts = e?.tailscale;
    return [
        {
            id: 'public' as const,
            icon: 'globe' as const,
            title: 'Public domain',
            short: 'Public',
            sub:
                proxy.value || (setup.value ? 'No reverse proxy set up by the installer' : 'Through the reverse proxy'),
            disabled: !!setup.value && !setup.value.sites,
        },
        {
            id: 'vpn' as const,
            icon: 'lock' as const,
            title: 'VPN only',
            short: 'VPN',
            sub: 'Only the networks you list can reach it',
            disabled: !!setup.value && !setup.value.sites,
        },
        {
            id: 'tailscale' as const,
            icon: 'security' as const,
            title: 'Tailscale only',
            short: 'Tailscale',
            sub: !e
                ? "On this server's tailnet name"
                : !ts
                  ? 'Tailscale is not installed'
                  : !ts.running
                    ? 'Tailscale is not running'
                    : !ts.https
                      ? 'Enable HTTPS in the Tailscale console (DNS page) first'
                      : `https://${ts.name}:port, private to your tailnet`,
            disabled: !!e && !(ts?.running && ts.https),
        },
        {
            id: 'local' as const,
            icon: 'server' as const,
            title: 'No domain',
            short: 'Local',
            sub: 'Reachable on 127.0.0.1 only, for other containers or an SSH tunnel',
            disabled: false,
        },
    ];
});
const selectOptions = computed(() =>
    options.value.map((o) => ({
        value: o.id,
        label: o.title,
        hint: o.sub,
        disabled: o.disabled && o.id !== access.value,
    }))
);
</script>

<template>
    <div class="access">
        <!-- Four choices with an explanation each: the shared select, unavailable ones greyed with their reason -->
        <M3Select v-model="access" label="Who can reach it" :options="selectOptions" />
        <div v-if="access === 'public' || access === 'vpn'" class="grid">
            <div class="ffield">
                <label class="tf">
                    <span class="lbl">Domain</span>
                    <input v-model.trim="domain" placeholder="app.example.com" spellcheck="false" />
                </label>
                <small>Point its DNS to this server; HTTPS is automatic</small>
            </div>
            <div v-if="access === 'vpn'" class="ffield">
                <label class="tf">
                    <span class="lbl">Allowed networks</span>
                    <input v-model.trim="allow" placeholder="10.8.0.0/24, 192.168.1.0/24" spellcheck="false" />
                </label>
                <small>Your devices must reach the domain through these networks</small>
            </div>
        </div>
        <div v-if="access === 'vpn' && vpnNets.length" class="nets">
            <span class="muted small">Found here:</span>
            <button
                v-for="n in vpnNets"
                :key="n.cidr"
                type="button"
                class="chip chip-outline st net"
                @click="addNet(n.cidr)"
            >
                <Icon name="plus" :size="14" /> {{ n.label }}
            </button>
        </div>
        <p v-if="access === 'tailscale' && tsPort && env?.tailscale" class="muted small" style="margin: 0">
            Served at <code>https://{{ env.tailscale.name }}:{{ tsPort }}</code>
        </p>
    </div>
</template>

<style scoped>
.access {
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
    align-items: start;
    gap: 12px;
}
/* Hint under the box, so fields in a row are the same height. */
.ffield {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
}
.ffield small {
    padding-left: 16px;
    font-size: 12px;
    line-height: 16px;
    color: var(--on-sv);
}
.nets {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}
.net {
    border: 1px solid var(--outline-v);
    background: transparent;
    font: inherit;
    font-size: 12px;
}
</style>
