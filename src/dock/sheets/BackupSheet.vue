<template>
    <ModalSheet title="Import / export" @close="emit('close')">
        <textarea
            ref="text" v-model="json" class="input" rows="9" aria-label="Backup JSON"
            placeholder="Exported JSON appears here. Paste JSON here and press Import to add panels."
        />
        <div class="actions">
            <button type="button" class="btn btn-small" @click="doExport">Export</button>
            <button type="button" class="btn btn-small btn-amber" @click="doImport">Import</button>
            <input type="file" accept=".json,application/json" class="input" aria-label="Load a backup file" @change="onFile" />
        </div>
        <p class="muted" role="status">
            <template v-if="outcome?.kind === 'exported'">Copy this text to back it up.</template>
            <template v-else-if="outcome?.kind === 'imported'">Imported {{ outcome.panels }} panel(s) and {{ outcome.designs }} saved design(s).</template>
            <template v-else-if="outcome?.kind === 'failed'">Import failed: {{ outcome.reason }}</template>
            <template v-else-if="outcome?.kind === 'deleted'">All panels deleted.</template>
        </p>
        <div class="actions">
            <ConfirmButton class="btn-small btn-danger" @confirm="doClear">
                Delete all panels
                <template #armed>Really delete everything?</template>
            </ConfirmButton>
        </div>
    </ModalSheet>
</template>

<script setup lang="ts">
// The sheet opened by "Import / export": back up all panels and saved designs as JSON, import them again, or delete everything.
import { nextTick, ref } from 'vue';
import { exportJson } from '../../shared/model/exportJson';
import { parseImportAll } from '../../shared/model/parseImportAll';
import ConfirmButton from '../../ui/components/ConfirmButton.vue';
import { useDock } from '../composables/useDock';
import ModalSheet from '../../ui/sheets/ModalSheet.vue';

type Outcome = { kind: 'exported' } | { kind: 'imported'; panels: number; designs: number } | { kind: 'failed'; reason: string } | { kind: 'deleted' };

const emit = defineEmits<{ close: [] }>();
const dock = useDock();
const text = ref<HTMLTextAreaElement | null>(null);
const json = ref('');
const outcome = ref<Outcome | null>(null);

function doExport() {
    json.value = exportJson(dock.state.value);
    outcome.value = { kind: 'exported' };
    // select it so it can be copied straight away
    nextTick(() => text.value?.select());
}

function doImport() {
    try {
        const { panels, designs, groups } = parseImportAll(json.value);
        dock.importAll(panels, designs, groups);
        outcome.value = { kind: 'imported', panels: panels.length, designs: designs.length };
    } catch (e) {
        outcome.value = { kind: 'failed', reason: (e as Error).message };
    }
}

function doClear() {
    dock.clearAll();
    outcome.value = { kind: 'deleted' };
}

function onFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) file.text().then((t) => (json.value = t));
}
</script>
