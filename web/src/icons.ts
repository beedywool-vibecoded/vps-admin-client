// VPS Admin's own icon names (the panel's), on top of the kit's (lib/icons.ts in the kit). Each is
// a ligature of the self-hosted Material Symbols subset: after adding one, run `npm run icons`.
// Group icons chosen in Containers are saved on the server by these names: never rename one.
import type { IconMap } from '@beedywool/kit';

export const ICONS = {
    chevronUp: 'expand_less',
    overview: 'dashboard',
    terminal: 'terminal',
    power: 'power_settings_new',
    apps: 'rocket_launch',
    branch: 'account_tree',
    services: 'list_alt',
    containers: 'deployed_code',
    security: 'security',
    updates: 'system_update_alt',
    restart: 'restart_alt',
    logs: 'subject',
    'chevron-right': 'chevron_right',
    phone: 'smartphone',
    globe: 'public',
    trash: 'delete',
    folder: 'folder',
    database: 'database',
    game: 'sports_esports',
    music: 'music_note',
    film: 'movie',
    chat: 'chat_bubble',
    mail: 'mail',
    cart: 'shopping_cart',
    code: 'code',
    robot: 'smart_toy',
    chart: 'bar_chart',
    camera: 'photo_camera',
    book: 'menu_book',
    heart: 'favorite',
    leaf: 'eco',
    paw: 'pets',
    coffee: 'coffee',
    cpu: 'memory',
    wrench: 'build',
    users: 'group',
    map: 'map',
    server: 'dns',
    shop: 'storefront',
    stop: 'stop',
    assistant: 'auto_awesome',
    // Brand marks Material Symbols doesn't have: drawn from their official path
    github: {
        path: 'M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2 0-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3',
    },
} as const satisfies IconMap;

declare module '@beedywool/kit/lib/icons' {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface IconRegistry extends Record<keyof typeof ICONS, true> {}
}
