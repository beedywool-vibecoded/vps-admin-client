// The client's identity, handed to the kit once in main.ts (`app.use(kit, { app: APP, mark: MARK… })`)
// and read here by the app's own pages.
import type { KitApp, KitMark, ThemeConfig } from '@beedywool/kit';
import type { NavItem } from '@beedywool/kit/components/AppShell.vue';
import { argbFromHex, Hct, SchemeTonalSpot, type DynamicScheme } from '@material/material-color-utilities';
import { h } from 'vue';

export const APP = {
    name: 'VPS Admin',
    brand: 'VPS ADMIN',
    /** Prefixes everything kept in localStorage (servers, theme, app lock) and the caches (sw.js) */
    id: 'vpsadmin',
} as const satisfies KitApp;

/** The panel's mark: its three lines inside the cookie (SVG in the shape's 100 × 100 box) */
export const MARK: KitMark = {
    draw: {
        render: () =>
            h('path', {
                d: 'M32 40h36M32 50h36M32 60h24',
                stroke: 'var(--on-pc)',
                'stroke-width': 6,
                'stroke-linecap': 'round',
            }),
    },
};

/**
 * The panel's sections: rail on a computer; on a phone the four `mobile` ones in the bottom bar,
 * the others in the menu of the shape in the middle.
 */
export const NAV: NavItem[] = [
    { to: '/', label: 'Overview', icon: 'overview' },
    { to: '/containers', label: 'Containers', icon: 'containers' },
    { to: '/services', label: 'Services', icon: 'services', mobile: false },
    { to: '/proxy', label: 'Proxy', icon: 'globe', mobile: false },
    { to: '/security', label: 'Security', icon: 'security', mobile: false },
    { to: '/apps', label: 'Apps', icon: 'apps' },
    { to: '/assistant', label: 'Assistant', icon: 'assistant' },
    { to: '/scripts', label: 'Scripts', icon: 'terminal', mobile: false },
    { to: '/updates', label: 'Updates', icon: 'updates', mobile: false },
    { to: '/backups', label: 'Backups', icon: 'cloud', mobile: false },
    { to: '/settings', label: 'Settings', icon: 'settings', mobile: false },
];

const hex = (argb: number) => `#${(argb & 0xffffff).toString(16).padStart(6, '0')}`;

/**
 * The theme: the choices kept under "vpsadmin.seed" and "vpsadmin.mode" stay (the app's id). Commands
 * and logs use a dark surface in light mode too, as in the panel. No notifications: nothing to
 * announce to the Launcher.
 */
export const THEME: ThemeConfig = {
    extraRoles: (scheme: DynamicScheme, dark: boolean, seed: string) => {
        const night = dark ? scheme : new SchemeTonalSpot(Hct.fromInt(argbFromHex(seed)), true, 0);
        return {
            '--code-bg': hex(night.surfaceContainerLowest),
            '--code-fg': hex(night.onSurface),
            '--code-border': hex(night.outlineVariant),
        };
    },
};
