<template>
    <form class="saveas" :hidden="!open" @submit.prevent="submit">
        <label for="duplicate-name"><template v-if="editor.groupMode">Duplicate group</template><template v-else>Duplicate design</template></label>
        <input id="duplicate-name" ref="input" v-model="title" class="input" type="text" aria-label="Name of the copy" @keydown.esc="emit('close')" />
        <button type="submit" class="btn btn-small btn-amber">Create copy</button>
        <button type="button" class="btn btn-small" @click="emit('close')">Cancel</button>
    </form>
</template>

<script setup lang="ts">
// The row under the header for "Duplicate design": asks for a name and saves the draft as a new custom design.
import { nextTick, ref, watch } from 'vue';
import { useEditor } from '../composables/useEditor';
import { copyName } from '../model/copyName';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const editor = useEditor();
const input = ref<HTMLInputElement | null>(null);
const title = ref('');

watch(() => props.open, async (open) => {
    if (!open) return;
    if (editor.groupMode) {
        title.value = copyName(editor.name.value);
        await nextTick();
        input.value?.focus();
        input.value?.select();
        return;
    }
    title.value = copyName(editor.library.value.find((e) => editor.origin.value?.kind === 'custom' && e.id === editor.origin.value.id)?.name ?? editor.name.value);
    await nextTick();
    input.value?.focus();
    input.value?.select();
});

function submit() {
    if (editor.groupMode) editor.duplicateGroup(title.value);
    else editor.duplicateDesign(title.value);
    emit('close');
}
</script>
