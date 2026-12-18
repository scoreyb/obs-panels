<template>
    <ModalSheet ref="sheet" title="Use the new group" @close="editor.resolveGroupUse('none')">
        <p class="muted">Saved “{{ editor.savedName.value }}” to your groups; “{{ ask.presetName }}” itself is never changed. Use the new group for:</p>
        <div class="actions">
            <button v-if="ask.hasPanel" type="button" class="btn btn-small btn-amber" @click="choose('panel')">These panels only</button>
            <button v-if="ask.count > 1 || !ask.hasPanel" type="button" class="btn btn-small" :class="{ 'btn-amber': !ask.hasPanel }" @click="choose('all')">
                All {{ ask.count }} dock <template v-if="ask.count === 1">instance</template><template v-else>instances</template> of {{ ask.presetName }}
            </button>
            <button type="button" class="btn btn-small" @click="choose('none')">Not now</button>
        </div>
    </ModalSheet>
</template>

<script setup lang="ts">
// Asked after Save turned a built-in group into a saved one: which dock instances of the built-in group should switch to it.
import { ref } from 'vue';
import ModalSheet from '../../ui/sheets/ModalSheet.vue';
import { useEditor } from '../composables/useEditor';
import type { GroupUsePrompt } from '../GroupUsePrompt';
import type { UseChoice } from '../UseChoice';

defineProps<{ ask: GroupUsePrompt }>();
const editor = useEditor();
const sheet = ref<InstanceType<typeof ModalSheet> | null>(null);

function choose(choice: UseChoice) {
    editor.resolveGroupUse(choice);
    sheet.value?.close();
}
</script>
