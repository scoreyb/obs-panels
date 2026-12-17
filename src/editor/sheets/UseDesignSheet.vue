<template>
    <ModalSheet ref="sheet" title="Use the new design" @close="editor.resolveUse('none')">
        <p class="muted">Saved “{{ editor.savedName.value }}” to your designs. Use it for:</p>
        <div class="actions">
            <button type="button" class="btn btn-small btn-amber" @click="choose('panel')">This panel only</button>
            <button v-if="ask.count > 1" type="button" class="btn btn-small" @click="choose('all')">All {{ ask.count }} panels using {{ ask.presetName }}</button>
            <button type="button" class="btn btn-small" @click="choose('none')">Not now</button>
        </div>
    </ModalSheet>
</template>

<script setup lang="ts">
// Asked after "Save design" turned a preset into a custom design: which panels should switch to it. The preset itself is never changed.
import { ref } from 'vue';
import ModalSheet from '../../ui/sheets/ModalSheet.vue';
import { useEditor } from '../composables/useEditor';
import type { UseChoice } from '../UseChoice';
import type { UsePrompt } from '../UsePrompt';

defineProps<{ ask: UsePrompt }>();
const editor = useEditor();
const sheet = ref<InstanceType<typeof ModalSheet> | null>(null);

function choose(choice: UseChoice) {
    editor.resolveUse(choice);
    sheet.value?.close();
}
</script>
