<template>
    <div class="sticky-top">
        <DockHeader :failed="failed" />
        <div class="error-banner" role="alert" :hidden="!dock.error.value">{{ dock.error.value }}</div>
        <OnAir />
    </div>
    <RundownHead />
    <div class="rundown">
        <PanelCard
            v-for="{ panel, index } in shown" :key="panel.id" :panel="panel" :index="index" :total="panels.length"
            :selected="dock.selected.value === panel.id"
        />
        <p v-if="!shown.length" class="empty">
            <template v-if="panels.length">Nothing is live.</template>
            <template v-else>No panels yet. Add one with “+ From preset”.</template>
        </p>
    </div>
    <footer class="foot">
        <button type="button" class="btn" @click="sheet = 'preset'">+ From preset</button>
        <a class="btn" href="editor.html">Design editor</a>
        <button type="button" class="btn" @click="sheet = 'backup'">Import / export</button>
    </footer>
    <PresetSheet v-if="sheet === 'preset'" @close="sheet = null" />
    <BackupSheet v-if="sheet === 'backup'" @close="sheet = null" />
</template>

<script setup lang="ts">
// The control dock: on-air controls, the rundown of panel cards, and the footer with the preset and backup sheets.
import { computed, onMounted, provide, ref } from 'vue';
import { useDockStore } from '../composables/useDockStore';
import { useLinkStatus } from '../composables/useLinkStatus';
import { DockKey } from '../DockKey';
import BackupSheet from '../sheets/BackupSheet.vue';
import PresetSheet from '../sheets/PresetSheet.vue';
import DockHeader from './DockHeader.vue';
import OnAir from './OnAir.vue';
import PanelCard from './PanelCard.vue';
import RundownHead from './RundownHead.vue';

const dock = useDockStore();
provide(DockKey, dock);
const failed = useLinkStatus(dock);
const sheet = ref<'preset' | 'backup' | null>(null);

const panels = computed(() => dock.state.value.panels);
const shown = computed(() => panels.value.map((panel, index) => ({ panel, index })).filter((e) => dock.filter.value === 'all' || e.panel.display));

onMounted(() => dock.start());
</script>

<style lang="scss">
.sticky-top { position: sticky; top: 0; z-index: 6; background: var(--bg); }
.error-banner { margin: 8px 16px 0; padding: 8px 10px; border-radius: 8px; background: #3a1414; border: 1px solid #8a2c2c; color: #ffb4b4; }
.rundown { display: flex; flex-direction: column; gap: 8px; padding: 6px 16px 28px; flex: 1; }
.empty { color: var(--muted); text-align: center; margin: 24px 0; }
.foot { position: sticky; bottom: 0; background: var(--bg); border-top: 1px solid var(--line); padding: 12px 16px 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(104px, 1fr)); gap: 8px; z-index: 5; }
.foot .btn { min-height: 44px; padding: 8px; }
</style>
