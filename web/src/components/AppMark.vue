<script setup lang="ts">
// VPS Admin's mark: an M3 Expressive cookie with three lines, in the theme colors (the same mark as
// the panel's rail and the app icons drawn from web/public/favicon.svg)
import M3Shape from './M3Shape.vue';

withDefaults(defineProps<{ size?: number }>(), { size: 48 });
</script>

<template>
    <M3Shape kind="cookie" :size="size" fill="var(--pc)" class="mark">
        <path d="M32 40h36M32 50h36M32 60h24" stroke="var(--on-pc)" stroke-width="6" stroke-linecap="round" />
    </M3Shape>
</template>

<style scoped>
.mark {
    flex: none;
}
</style>
