<script setup lang="ts">
import { serverTarget } from '@/lib/api';
import { computed, onMounted, ref } from 'vue';
import M3Shape from '@beedywool/kit/components/M3Shape.vue';
import M3Expand from '@beedywool/kit/components/M3Expand.vue';
import SwitchRow from '@beedywool/kit/components/SwitchRow.vue';
import Icon from '@beedywool/kit/components/Icon.vue';
import RebootDialog from '@/components/RebootDialog.vue';
import { api, type Check, type UpdateStatus } from '@/lib/api';
import { ago, dateTime } from '@/lib/vpsFormat';
import { confirm } from '@/lib/panelConfirm';
import { toast, toastError } from '@beedywool/kit/lib/ui';

const st = ref<UpdateStatus | null>(null);
const packages = ref<Check | null>(null);
const reboot = ref<Check | null>(null);
const checking = ref(false);
const installing = ref(false);
const rebootOpen = ref(false);
const source = ref('');
const sourceSaving = ref(false);

const auto = computed({
    get: () => st.value?.auto ?? false,
    set: (v) => save({ auto: v }),
});
const pre = computed({
    get: () => st.value?.prerelease ?? false,
    set: (v) => save({ prerelease: v }),
});

async function save(s: { auto?: boolean; prerelease?: boolean }) {
    try {
        st.value = await api.updateSettings(s);
    } catch (e) {
        toastError(e);
    }
}

async function check() {
    checking.value = true;
    try {
        st.value = await api.checkUpdate();
        toast(st.value.available ? `${st.value.latest?.tag} is available` : 'The agent is up to date');
    } catch (e) {
        toastError(e);
        // Keep showing the error the check recorded for this source.
        st.value = await api.update().catch(() => st.value);
    } finally {
        checking.value = false;
    }
}

// Empty repo resets to the build's default repository.
async function setSource(repo: string) {
    sourceSaving.value = true;
    try {
        st.value = await api.updateSettings({ repo });
        source.value = st.value.repo;
        await check();
    } catch (e) {
        toastError(e);
    } finally {
        sourceSaving.value = false;
    }
}

// After installing, the agent restarts; poll until the new version answers.
async function install() {
    const tag = st.value?.latest?.tag;
    const ok = await confirm({
        title: `Install ${tag}?`,
        body: 'The agent checks the signature, swaps the binary and restarts. The panel reconnects by itself; if the new version fails to start, the previous one comes back automatically.',
        action: 'Install',
    });
    if (!ok) return;
    installing.value = true;
    try {
        await api.applyUpdate();
        for (let i = 0; i < 60; i++) {
            await new Promise((r) => setTimeout(r, 2000));
            try {
                const t = serverTarget('/api/health')!;
                const h = await fetch(t.url, { headers: t.headers, cache: 'no-store' }).then((r) => r.json());
                if (h.version === tag) {
                    toast(`Updated to ${tag}`);
                    st.value = await api.update();
                    return;
                }
            } catch {
                // restarting
            }
        }
        toast(
            'The agent did not come back with the new version. It may have rolled back, check the status below.',
            true
        );
        st.value = await api.update();
    } catch (e) {
        toastError(e);
    } finally {
        installing.value = false;
    }
}

onMounted(async () => {
    try {
        st.value = await api.update();
        source.value = st.value.repo;
        const sec = await api.security();
        packages.value = sec.checks.find((c) => c.id === 'updates') ?? null;
        reboot.value = sec.checks.find((c) => c.id === 'reboot') ?? null;
    } catch (e) {
        toastError(e);
    }
});
</script>

<template>
    <div class="page">
        <div class="page-title">
            <h1>Updates</h1>
        </div>

        <section class="card stack">
            <div class="head">
                <div class="ident">
                    <M3Shape kind="cookie" :size="48" fill="var(--pc)" />
                    <div class="grow">
                        <h2>VPS Admin agent</h2>
                        <div class="muted small">
                            Version <strong>{{ st?.current ?? '…' }}</strong> ·
                            {{ st?.checkedAt ? `checked ${ago(st.checkedAt)}` : 'never checked' }}
                        </div>
                    </div>
                </div>
                <div class="head-acts">
                    <button class="btn btn-tonal st" type="button" :disabled="checking || installing" @click="check">
                        {{ checking ? 'Checking…' : 'Check now' }}
                    </button>
                    <button
                        v-if="st?.available"
                        class="btn btn-filled st"
                        type="button"
                        :disabled="installing"
                        @click="install"
                    >
                        {{ installing ? 'Installing…' : `Install ${st.latest?.tag}` }}
                    </button>
                </div>
            </div>

            <div v-if="st?.error" class="note bad"><Icon name="alert" :size="18" /> {{ st.error }}</div>
            <div v-if="st?.lastResult" class="note" :class="{ bad: st.lastResult.startsWith('rolled back') }">
                <Icon :name="st.lastResult.startsWith('rolled back') ? 'alert' : 'history'" :size="18" />
                Last update: {{ st.lastResult
                }}{{
                    st.lastResult.startsWith('rolled back')
                        ? '  (it failed to start: the previous version is back)'
                        : ''
                }}
            </div>

            <div v-if="st?.latest" class="release">
                <div class="rel-head">
                    <strong>{{ st.latest.tag }}</strong>
                    <span v-if="st.latest.prerelease" class="chip">pre-release</span>
                    <span class="muted small rel-date">{{ dateTime(st.latest.published) }}</span>
                    <a
                        v-tip="'Release on GitHub'"
                        :href="st.latest.url"
                        target="_blank"
                        rel="noopener"
                        class="icon-btn st"
                        aria-label="Release on GitHub"
                        ><Icon name="external" :size="20"
                    /></a>
                </div>
                <pre class="notes">{{ st.latest.notes || 'No release notes.' }}</pre>
            </div>

            <M3Expand class="source">
                <template #summary>
                    <span class="src-sum">
                        <span>Update source</span>
                        <span class="muted small ellipsis">{{ st?.repo ?? '…' }}</span>
                    </span>
                </template>
                <div class="src-body">
                    <div class="muted small">
                        Releases are read from this GitHub repository. Use <code>{{ st?.defaultRepo ?? '…' }}</code> for
                        the official builds, or a link to your own fork. Only builds signed with the project key are
                        installed.
                    </div>
                    <form class="source-form" @submit.prevent="setSource(source.trim())">
                        <label class="tf"
                            ><span class="lbl">Update source repository</span>
                            <input
                                v-model="source"
                                placeholder="owner/name or https://github.com/owner/name"
                                aria-label="Update source repository"
                                spellcheck="false"
                                autocomplete="off"
                            />
                        </label>
                        <button
                            class="btn btn-tonal st"
                            type="submit"
                            :disabled="sourceSaving || !source.trim() || source.trim() === st?.repo"
                        >
                            {{ sourceSaving ? 'Saving…' : 'Use this source' }}
                        </button>
                        <button
                            v-if="st && st.repo !== st.defaultRepo"
                            class="btn btn-text st"
                            type="button"
                            :disabled="sourceSaving"
                            @click="setSource('')"
                        >
                            Reset to the default
                        </button>
                    </form>
                </div>
            </M3Expand>
            <div class="linked">
                <SwitchRow
                    v-model="auto"
                    label="Install updates automatically"
                    hint="Checks every 6 hours. Only signed builds are installed."
                    :disabled="!st"
                />
                <SwitchRow
                    v-model="pre"
                    label="Follow pre-releases"
                    hint="Get release candidates before they are marked stable."
                    :disabled="!st"
                />
            </div>
        </section>

        <section class="card stack">
            <div class="head">
                <div class="ident">
                    <M3Shape kind="clover" :size="48" fill="var(--tc)" />
                    <div class="grow">
                        <h2>System packages</h2>
                        <div class="muted small">{{ packages?.detail ?? 'Checking…' }}</div>
                    </div>
                </div>
                <button
                    class="btn st"
                    :class="reboot && reboot.status !== 'ok' ? 'btn-filled' : 'btn-outlined'"
                    type="button"
                    @click="rebootOpen = true"
                >
                    <Icon name="power" :size="18" /> Restart the server
                </button>
            </div>
            <div v-if="reboot && reboot.status !== 'ok'" class="note">
                <Icon name="info" :size="18" /> {{ reboot.detail }}
            </div>
            <p class="muted small" style="margin: 0">
                Until the assistant can do it, use <code>sudo apt full-upgrade</code> (or your distribution's
                equivalent) over SSH.
            </p>
        </section>
        <RebootDialog v-model="rebootOpen" />
    </div>
</template>

<style scoped>
.stack {
    display: flex;
    flex-direction: column;
    gap: 16px;
}
/* Shape and title stay together; the buttons go after them, or under them on a phone */
.head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
}
.ident {
    flex: 1 1 260px;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 14px;
}
.ident h2 {
    font-size: 20px;
}
.head-acts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}
.src-sum {
    display: flex;
    flex-direction: column;
    min-width: 0;
}
.src-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 4px;
}
.head h2 {
    font-size: 22px;
}
.note {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--sch);
    font-size: 14px;
}
.note.bad {
    background: var(--ec);
    color: var(--on-ec);
}
.note svg {
    flex-shrink: 0;
    margin-top: 1px;
}
.release {
    border-radius: 18px;
    background: var(--sch);
    padding: 14px 16px;
}
.rel-head {
    display: flex;
    align-items: center;
    gap: 10px;
}
.rel-date {
    flex: 1;
    min-width: 0;
}
.notes {
    margin: 10px 0 0;
    max-height: 260px;
    overflow: auto;
    font-family: var(--font);
    font-size: 14px;
    white-space: pre-wrap;
    color: var(--on-sv);
}
.setting {
    display: flex;
    align-items: center;
    gap: 16px;
    padding-top: 14px;
    border-top: 1px solid var(--sch);
}
.source {
    flex-wrap: wrap;
}
.source-form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    width: 100%;
}
.source-form .tf {
    flex: 1 1 280px;
    min-width: 220px;
}
</style>
