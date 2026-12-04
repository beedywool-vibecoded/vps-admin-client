<script setup lang="ts">
// Overrides of the generated build. Empty fields keep the placeholder defaults.
import { computed } from 'vue';
import M3Expand from '@beedywool/kit/components/M3Expand.vue';

export interface Commands {
    installCmd: string;
    buildCmd: string;
    startCmd: string;
    dockerfile: string;
    composeFile: string;
}

const model = defineModel<Commands>({ required: true });
const props = defineProps<{ build: string }>();

const custom = computed(() => Object.values(model.value).some(Boolean));
const node = computed(() => props.build === 'node' || props.build === 'static');
</script>

<template>
    <M3Expand class="cmds" :initially-open="custom">
        <template #summary>
            <div class="grow">
                <div>Custom commands</div>
                <div class="muted small">
                    {{
                        custom
                            ? 'Some steps are customized'
                            : 'Optional: replace the default install, build and start steps'
                    }}
                </div>
            </div>
        </template>
        <div class="grid">
            <template v-if="node || !build">
                <div class="ffield">
                    <label class="tf">
                        <span class="lbl">Install</span>
                        <input v-model.trim="model.installCmd" placeholder="npm ci" spellcheck="false" />
                    </label>
                </div>
                <div class="ffield">
                    <label class="tf">
                        <span class="lbl">Build</span>
                        <input v-model.trim="model.buildCmd" placeholder="npm run build" spellcheck="false" />
                    </label>
                </div>
                <div v-if="build !== 'static'" class="ffield">
                    <label class="tf">
                        <span class="lbl">Start</span>
                        <input v-model.trim="model.startCmd" placeholder="npm start" spellcheck="false" />
                    </label>
                    <small>Runs with <code>sh -c</code>, <code>PORT=3000</code> is set</small>
                </div>
            </template>
            <div v-if="build === 'dockerfile' || !build" class="ffield">
                <label class="tf">
                    <span class="lbl">Dockerfile</span>
                    <input v-model.trim="model.dockerfile" placeholder="Dockerfile" spellcheck="false" />
                </label>
                <small>Relative to the root folder</small>
            </div>
            <div v-if="build === 'compose' || !build" class="ffield">
                <label class="tf">
                    <span class="lbl">Compose file</span>
                    <input v-model.trim="model.composeFile" placeholder="compose.yaml" spellcheck="false" />
                </label>
                <small>Relative to the root folder</small>
            </div>
        </div>
    </M3Expand>
</template>

<style scoped>
.cmds {
    border: 1px solid var(--outline-v);
    border-radius: 16px;
    padding: 6px;
}
.cmds :deep(.head) {
    padding: 8px 10px;
}
.grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    align-items: start;
    gap: 12px;
    padding: 10px 10px 8px;
}
/* Hint under the box, so fields keep one height. */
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
</style>
