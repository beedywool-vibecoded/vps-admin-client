<script setup lang="ts">
// Material Symbols Rounded: each name is a ligature of the self-hosted font
// (subset built by tools/build-icons.sh). No icon is drawn in code.
const SYMBOL = {
    // Navigation (filled when the section is the current one)
    home: 'home',
    gallery: 'widgets',
    settings: 'settings',
    profile: 'account_circle',
    person: 'person',
    inbox: 'inbox',
    // Actions
    plus: 'add',
    edit: 'edit',
    remove: 'delete',
    check: 'check',
    close: 'close',
    back: 'arrow_back',
    more: 'more_vert',
    search: 'search',
    send: 'arrow_upward',
    copy: 'content_copy',
    share: 'share',
    download: 'download',
    upload: 'upload',
    reset: 'refresh',
    external: 'open_in_new',
    logout: 'logout',
    drag: 'drag_indicator',
    pause: 'pause',
    sync: 'sync',
    tune: 'tune',
    random: 'shuffle',
    // Disclosure
    chevron: 'expand_more',
    chevronLeft: 'chevron_left',
    chevronRight: 'chevron_right',
    chevronUp: 'expand_less',
    link: 'link',
    // Status
    alert: 'warning',
    info: 'info',
    done: 'check_circle',
    offline: 'cloud_off',
    bell: 'notifications',
    bellOn: 'notifications_active',
    bellOff: 'notifications_off',
    // Things
    list: 'list',
    label: 'label',
    calendar: 'calendar_month',
    clock: 'schedule',
    timer: 'timer',
    history: 'history',
    box: 'inventory_2',
    key: 'key',
    lock: 'lock',
    lockOpen: 'lock_open_right',
    pin: 'pin',
    fingerprint: 'fingerprint',
    shield: 'admin_panel_settings',
    storage: 'database',
    update: 'system_update',
    devices: 'devices',
    palette: 'palette',
    sun: 'light_mode',
    moon: 'dark_mode',
    clear: 'backspace',
    backspace: 'backspace',
    icon: 'interests',
    star: 'star',
    bolt: 'bolt',
    // From the VPS Admin panel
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
    play: 'play_arrow',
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
    cloud: 'cloud',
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
    image: 'image',
    video: 'videocam',
    cpu: 'memory',
    wrench: 'build',
    users: 'group',
    map: 'map',
    server: 'dns',
    shop: 'storefront',
    stop: 'stop',
    assistant: 'auto_awesome',
} as const;

// Brand marks Material Symbols doesn't have: drawn from their official path
const BRAND = {
    github: 'M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2 0-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3',
} as const;

export type IconName = keyof typeof SYMBOL | keyof typeof BRAND;

withDefaults(defineProps<{ name: IconName; size?: number; filled?: boolean }>(), { size: 22, filled: false });
</script>

<template>
    <svg
        v-if="name in BRAND"
        :width="size"
        :height="size"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        class="brand"
    >
        <path :d="BRAND[name as keyof typeof BRAND]" />
    </svg>
    <span
        v-else
        class="ms"
        :class="{ filled }"
        :style="{ fontSize: `${size}px`, width: `${size}px`, height: `${size}px` }"
        aria-hidden="true"
        >{{ SYMBOL[name as keyof typeof SYMBOL] }}</span
    >
</template>

<style scoped>
.ms {
    font-family: 'Material Symbols Rounded';
    font-weight: normal;
    font-style: normal;
    line-height: 1;
    display: inline-grid;
    place-items: center;
    overflow: hidden;
    flex-shrink: 0;
    letter-spacing: normal;
    text-transform: none;
    white-space: nowrap;
    word-wrap: normal;
    direction: ltr;
    font-feature-settings: 'liga';
    -webkit-font-smoothing: antialiased;
    user-select: none;
}
.brand {
    flex-shrink: 0;
}
.ms.filled {
    font-variation-settings: 'FILL' 1;
}
</style>
