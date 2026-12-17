<template>
    <ModalSheet title="Import .obspanel" @close="emit('close')">
        <input type="file" accept=".obspanel,.json,application/json" class="input" aria-label="Choose a .obspanel file" @change="onFile" />
        <textarea v-model="text" class="input mono" rows="8" aria-label="Design file contents" placeholder="Paste the contents of a .obspanel file here"></textarea>
        <div class="actions">
            <button type="button" class="btn btn-small btn-amber" @click="add">Add to my designs</button>
        </div>
        <p class="muted" role="status">
            <template v-if="outcome?.kind === 'added'">Added “{{ outcome.name }}” to your designs.</template>
            <template v-else-if="outcome?.kind === 'added-group'">Added the group “{{ outcome.name }}” ({{ outcome.members }} panels) to your groups.</template>
            <template v-else-if="outcome?.kind === 'failed'">Import failed: {{ outcome.reason }}</template>
        </p>
    </ModalSheet>
</template>

<script setup lang="ts">
// The sheet opened by "Import .obspanel…": a design file (chosen or pasted) is added to the saved designs.
import { ref } from 'vue';
import ModalSheet from '../../ui/sheets/ModalSheet.vue';
import { libraryEntryFromFile } from '../../shared/designfile/libraryEntryFromFile';
import { groupEntryFromFile } from '../../shared/designfile/groupEntryFromFile';
import { parseGroupFile } from '../../shared/designfile/parseGroupFile';
import { parseDesignFile } from '../../shared/designfile/parseDesignFile';
import { useEditor } from '../composables/useEditor';

type Outcome = { kind: 'added'; name: string } | { kind: 'added-group'; name: string; members: number } | { kind: 'failed'; reason: string };

const emit = defineEmits<{ close: [] }>();
const editor = useEditor();
const text = ref('');
const outcome = ref<Outcome | null>(null);

function onFile(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) file.text().then((t) => (text.value = t));
}

function add() {
    try {
        // a group file adds a saved group, a design file a saved design
        if (/"format"\s*:\s*"obs-panels\/group"/.test(text.value)) {
            const group = groupEntryFromFile(parseGroupFile(text.value));
            editor.addGroupEntry(group);
            outcome.value = { kind: 'added-group', name: group.name, members: group.members.length };
            return;
        }
        const entry = libraryEntryFromFile(parseDesignFile(text.value));
        editor.addEntry(entry);
        outcome.value = { kind: 'added', name: entry.name };
    } catch (e) {
        outcome.value = { kind: 'failed', reason: (e as Error).message };
    }
}
</script>
