<script setup lang="ts">
// Placeholder while a card's data loads: rounded bars that shimmer, shaped like what comes
// (`rows`: list rows with a round icon; `lines`: text; `tiles`: a grid of stat tiles). Keeps the
// card at roughly its final height so nothing jumps when the data arrives. Reduced motion: still.
withDefaults(defineProps<{ kind?: 'rows' | 'lines' | 'tiles'; count?: number }>(), { kind: 'lines', count: 3 });
</script>

<template>
    <div class="sk" :class="kind" aria-busy="true" aria-label="Loading">
        <template v-if="kind === 'rows'">
            <div v-for="i in count" :key="i" class="row">
                <span class="bar dot" />
                <span class="col">
                    <span class="bar" :style="{ width: `${70 - ((i * 17) % 30)}%` }" />
                    <span class="bar thin" :style="{ width: `${45 - ((i * 11) % 20)}%` }" />
                </span>
            </div>
        </template>
        <template v-else-if="kind === 'tiles'">
            <span v-for="i in count" :key="i" class="bar tile" />
        </template>
        <template v-else>
            <span
                v-for="i in count"
                :key="i"
                class="bar"
                :style="{ width: i === count ? '55%' : `${92 - ((i * 13) % 20)}%` }"
            />
        </template>
    </div>
</template>

<style scoped>
.sk {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 4px 0;
}
.sk.tiles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 12px;
}
.row {
    display: flex;
    align-items: center;
    gap: 14px;
}
.col {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
}
.bar {
    display: block;
    height: 14px;
    border-radius: 7px;
    background: linear-gradient(90deg, var(--schh) 0%, var(--sch) 40%, var(--schh) 80%) 0 0 / 200% 100%;
    animation: shimmer 1.4s linear infinite;
}
.bar.thin {
    height: 10px;
}
.bar.dot {
    width: 40px;
    height: 40px;
    flex: none;
    border-radius: 20px;
}
.bar.tile {
    height: 96px;
    border-radius: 20px;
}
@keyframes shimmer {
    to {
        background-position: -200% 0;
    }
}
@media (prefers-reduced-motion: reduce) {
    .bar {
        animation: none;
    }
}
</style>
