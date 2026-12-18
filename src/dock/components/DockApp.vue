<template>
    <div class="sticky-top">
        <DockHeader :failed="failed" />
        <div class="error-banner" role="alert" :hidden="!dock.error.value">{{ dock.error.value }}</div>
        <OnAir />
    </div>
    <RundownHead />
    <div class="rundown">
        <template v-for="row in rows" :key="row.key">
            <div v-if="row.slot" class="drop-slot" :style="{ height: drag!.height + 'px' }" aria-hidden="true"></div>
            <PanelCard
                v-else :panel="row.panel!" :index="row.index!" :total="panels.length" :selected="dock.selected.value === row.panel!.id"
                :class="{ dragging: drag?.id === row.panel!.id }" :style="dragStyle(row.panel!.id)" @drag="startDrag($event, row.panel!.id)"
            />
        </template>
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
    <div class="toast" role="status" :hidden="!dock.toast.value">{{ dock.toast.value }}</div>
    <PresetSheet v-if="sheet === 'preset'" @close="sheet = null" />
    <BackupSheet v-if="sheet === 'backup'" @close="sheet = null" />
</template>

<script setup lang="ts">
// The control dock: on-air controls, the rundown of panel cards, and the footer with the preset and backup sheets.
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue';
import { useDockStore } from '../composables/useDockStore';
import { useLinkStatus } from '../composables/useLinkStatus';
import { useRundownDrag } from '../composables/useRundownDrag';
import type { Panel } from '../../shared/model/Panel';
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

// reordering by dragging: the dragged card follows the pointer, a placeholder shows where it will land
const { drag, start: startDrag } = useRundownDrag(() => shown.value.map((e) => e.panel.id), (id, beforeId) => dock.reorder(id, beforeId));
/** the cards in order, with the placeholder at the drop position (the dragged card keeps its own place in the list, out of the flow) */
const rows = computed(() => {
    const out: { key: string; slot?: boolean; panel?: Panel; index?: number }[] = [];
    let others = 0;
    for (const e of shown.value) {
        const dragged = drag.value?.id === e.panel.id;
        if (drag.value && !dragged && others === drag.value.to) out.push({ key: 'slot', slot: true });
        if (!dragged) others++;
        out.push({ key: e.panel.id, panel: e.panel, index: e.index });
    }
    if (drag.value && others === drag.value.to) out.push({ key: 'slot', slot: true });
    return out;
});
const dragStyle = (id: string) => (drag.value?.id === id ? { position: 'fixed', left: drag.value.left + 'px', top: drag.value.top + 'px', width: drag.value.width + 'px', zIndex: 20, pointerEvents: 'none' } : undefined);

/** Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z and Ctrl+Y redo; in a text field the browser's own undo keeps working */
function onKey(e: KeyboardEvent) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const key = e.key.toLowerCase();
    if (key === 'z' && !e.shiftKey) dock.undo();
    else if ((key === 'z' && e.shiftKey) || (key === 'y' && !e.shiftKey)) dock.redo();
    else return;
    e.preventDefault();
}
onMounted(() => {
    dock.start();
    window.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<style lang="scss">
.sticky-top { position: sticky; top: 0; z-index: 6; background: var(--bg); }
.error-banner { margin: 8px 16px 0; padding: 8px 10px; border-radius: 8px; background: #3a1414; border: 1px solid #8a2c2c; color: #ffb4b4; }
.rundown { display: flex; flex-direction: column; gap: 8px; padding: 6px 16px 28px; flex: 1; }
body.dragging-card { user-select: none; cursor: grabbing; }
.drop-slot { box-sizing: border-box; border-radius: 10px; border: 1px dashed var(--amber); background: rgba(255, 193, 90, 0.06); }
.card.dragging { box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5); opacity: 0.95; }
.toast { position: fixed; left: 50%; bottom: 76px; transform: translateX(-50%); z-index: 30; max-width: 90%; padding: 8px 14px; border-radius: 8px; background: #232a3a; border: 1px solid #36405a; color: var(--text); font-size: 12px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4); }
.toast[hidden] { display: none; }
.empty { color: var(--muted); text-align: center; margin: 24px 0; }
.foot { position: sticky; bottom: 0; background: var(--bg); border-top: 1px solid var(--line); padding: 12px 16px 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(104px, 1fr)); gap: 8px; z-index: 5; }
.foot .btn { min-height: 44px; padding: 8px; }
</style>
