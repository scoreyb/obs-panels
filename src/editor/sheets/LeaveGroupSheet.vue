<template>
    <ModalSheet ref="sheet" title="Unsaved group changes" @close="editor.resolveLeave(false)">
        <p class="muted">This group has changes you have not saved. Going on replaces this page and they are lost.</p>
        <div class="actions">
            <button type="button" class="btn btn-small btn-amber" @click="choose(false)">Keep editing</button>
            <button type="button" class="btn btn-small btn-danger" @click="choose(true)">Discard the changes and go on</button>
        </div>
    </ModalSheet>
</template>

<script setup lang="ts">
// Asked when something would replace the page (a new group, a look from START FROM, another group) while the group has unsaved changes.
import { ref } from 'vue';
import ModalSheet from '../../ui/sheets/ModalSheet.vue';
import { useEditor } from '../composables/useEditor';

const editor = useEditor();
const sheet = ref<InstanceType<typeof ModalSheet> | null>(null);

function choose(go: boolean) {
    editor.resolveLeave(go);
    sheet.value?.close();
}
</script>
