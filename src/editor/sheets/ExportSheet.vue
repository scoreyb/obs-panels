<template>
    <ModalSheet title="Export .obspanel" @close="emit('close')">
        <textarea ref="area" class="input mono" rows="12" readonly aria-label="Design file contents" :value="json"></textarea>
        <div class="actions">
            <button type="button" class="btn btn-small btn-amber" @click="copy">Copy</button>
            <button type="button" class="btn btn-small" @click="downloadText(editor.name.value || 'design', json)">Download again</button>
        </div>
        <p class="muted" role="status">
            <template v-if="outcome === 'copied'">Copied.</template>
            <template v-else-if="outcome === 'selected'">Selected: press Ctrl/Cmd+C to copy.</template>
            <template v-else>A download was started. If nothing was saved (OBS docks often block downloads), copy this text into a file named something.obspanel.</template>
        </p>
    </ModalSheet>
</template>

<script setup lang="ts">
// The sheet opened by "Export .obspanel": starts a download of the draft as a design file and shows the text for copying
// (OBS docks often block downloads).
import { onMounted, ref } from 'vue';
import ModalSheet from '../../ui/sheets/ModalSheet.vue';
import { useEditor } from '../composables/useEditor';
import { downloadText } from '../model/downloadText';

const emit = defineEmits<{ close: [] }>();
const editor = useEditor();
const area = ref<HTMLTextAreaElement | null>(null);
const json = editor.exportFile();
const outcome = ref<'copied' | 'selected' | null>(null);

onMounted(() => downloadText(editor.name.value || 'design', json));

async function copy() {
    area.value?.select();
    try {
        await navigator.clipboard.writeText(json);
        outcome.value = 'copied';
    } catch (e) {
        document.execCommand?.('copy');
        outcome.value = 'selected';
    }
}
</script>

<style lang="scss">
textarea.mono { font-family: var(--mono); font-size: 11px; }
</style>
