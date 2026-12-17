<template>
    <EditorHeader @export="sheet = 'export'" @save-as="saveAs = true; duplicate = false" @duplicate="duplicate = true; saveAs = false" />
    <SaveAsForm :open="saveAs" @close="saveAs = false" />
    <DuplicateForm :open="duplicate" @close="duplicate = false" />
    <div class="error-banner" role="alert" :hidden="!editor.notice.value">
        <template v-if="notice?.kind === 'missing-panel'">That panel no longer exists, so this is a new design. Saving puts it in your design library.</template>
        <template v-else-if="notice?.kind === 'missing-group'">That group no longer exists, so this is a new design.</template>
        <template v-else-if="notice?.kind === 'panel-deleted'">The panel was deleted in the dock, so it cannot be updated.</template>
        <template v-else-if="notice?.kind === 'id-taken'">“{{ notice.id }}” is already used by another {{ notice.what === 'tool' ? 'field or tool' : 'field' }}.</template>
        <template v-else-if="notice?.kind === 'id-invalid'">A {{ notice.what }} name starts with a letter and uses letters, digits and _.</template>
        <template v-else-if="notice?.kind === 'text'">{{ notice.message }}</template>
    </div>
    <div class="elayout">
        <DesignRail @import="sheet = 'import'" />
        <main class="centre">
            <StageTools />
            <GhostRow />
            <StageCanvas />
            <TimelineStrip />
            <p class="hint">Click the panel to style it. Drag to move: snaps to guides and an 8 px grid, hold Shift for free 1 px moves. Arrow keys nudge 1 px (Shift: 10).</p>
        </main>
        <aside class="insp" aria-label="Design inspector">
            <InspectorPanel />
        </aside>
    </div>
    <ExportSheet v-if="sheet === 'export'" @close="sheet = null" />
    <ImportSheet v-if="sheet === 'import'" @close="sheet = null" />
    <UseDesignSheet v-if="editor.usePrompt.value" :ask="editor.usePrompt.value" />
</template>

<script setup lang="ts">
// The design editor: header, the rail of looks and layers, the stage with its timeline, and the inspector.
import { computed, onBeforeUnmount, onMounted, provide, ref } from 'vue';
import DesignRail from '../rail/DesignRail.vue';
import ExportSheet from '../sheets/ExportSheet.vue';
import ImportSheet from '../sheets/ImportSheet.vue';
import InspectorPanel from '../inspector/InspectorPanel.vue';
import StageCanvas from '../stage/StageCanvas.vue';
import GhostRow from '../stage/GhostRow.vue';
import StageTools from '../stage/StageTools.vue';
import TimelineStrip from '../timeline/TimelineStrip.vue';
import { EditorKey } from '../EditorKey';
import { useEditorStore } from '../composables/useEditorStore';
import EditorHeader from './EditorHeader.vue';
import DuplicateForm from './DuplicateForm.vue';
import SaveAsForm from './SaveAsForm.vue';
import UseDesignSheet from '../sheets/UseDesignSheet.vue';

const editor = useEditorStore();
provide(EditorKey, editor);
const sheet = ref<'export' | 'import' | null>(null);
const saveAs = ref(false);
const duplicate = ref(false);
const notice = computed(() => editor.notice.value);

/** Ctrl/Cmd+S saves, scoped to this document */
function onKey(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        editor.save();
    }
}

onMounted(() => {
    document.addEventListener('keydown', onKey);
    editor.start();
    requestAnimationFrame(() => editor.replay());
});
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
</script>

<style lang="scss">
.error-banner { margin: 8px 20px 0; padding: 8px 10px; border-radius: 8px; background: #3a1414; border: 1px solid #8a2c2c; color: #ffb4b4; }
.elayout { display: flex; flex-wrap: wrap; flex: 1; align-items: stretch; }
.centre { flex: 999 1 520px; min-width: 0; padding: 16px 20px; display: flex; flex-direction: column; gap: 12px; }
.insp { flex: 1 1 320px; max-width: 360px; border-left: 1px solid var(--line); background: #111318; padding: 12px 16px 24px; }

@media (max-width: 1099px) {
    .elayout { flex-direction: column; flex-wrap: nowrap; }
    .insp { max-width: none; flex: none; border: 0; }
    .centre { order: -1; flex: none; }
}
</style>
