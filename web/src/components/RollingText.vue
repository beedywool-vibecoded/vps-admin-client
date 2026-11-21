<script setup lang="ts">
// A clock that rolls: each character sits in its own slot, and a changed one slides out while the
// new one slides in (from above when counting down, from below when time goes up), like an
// odometer. Reduced motion: it just changes (global rule in styles.css).
import { computed } from 'vue';

const props = defineProps<{ text: string; up?: boolean }>();
const chars = computed(() => props.text.split(''));
</script>

<template>
    <span class="roll" :class="{ up }" :aria-label="text">
        <!-- A new length (a minute digit appears) rebuilds the slots without rolling -->
        <span v-for="(c, i) in chars" :key="`${chars.length}:${i}`" class="slot" aria-hidden="true">
            <Transition name="roll">
                <span :key="c" class="ch">{{ c }}</span>
            </Transition>
        </span>
    </span>
</template>

<style scoped>
.roll {
    display: inline-flex;
    --from: -70%;
    --to: 70%;
}
.roll.up {
    --from: 70%;
    --to: -70%;
}
.slot {
    position: relative;
    display: inline-block;
    overflow: hidden;
    /* Room for the motion without clipping the glyphs */
    padding: 0.08em 0;
    margin: -0.08em 0;
}
.ch {
    display: inline-block;
}
.roll-enter-active,
.roll-leave-active {
    transition:
        translate 0.38s cubic-bezier(0.2, 0.9, 0.3, 1.15),
        opacity 0.3s var(--ease);
}
.roll-leave-active {
    position: absolute;
    inset: 0.08em 0 auto 0;
}
.roll-enter-from {
    translate: 0 var(--from);
    opacity: 0;
}
.roll-leave-to {
    translate: 0 var(--to);
    opacity: 0;
}
</style>
