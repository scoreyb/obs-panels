<template>
    <form class="saveas" :hidden="!open" @submit.prevent="submit">
        <label for="saveas-name">Save as preset</label>
        <input id="saveas-name" ref="input" v-model="title" class="input" type="text" aria-label="Preset name" placeholder="Name for this preset" @keydown.esc="emit('close')" />
        <button type="submit" class="btn btn-small btn-amber">Save</button>
        <button type="button" class="btn btn-small" @click="emit('close')">Cancel</button>
    </form>
</template>

<script setup lang="ts">
// The row under the header for "Save as preset": asks for a name and adds the draft to the saved designs.
import { nextTick, ref, watch } from 'vue';
import { useEditor } from '../composables/useEditor';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();
const editor = useEditor();
const input = ref<HTMLInputElement | null>(null);
const title = ref('');

watch(() => props.open, async (open) => {
    if (!open) return;
    title.value = editor.name.value;
    await nextTick();
    input.value?.focus();
    input.value?.select();
});

function submit() {
    editor.saveAsPreset(title.value);
    emit('close');
}
</script>

<style lang="scss">
.saveas { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 20px; background: var(--card); border-bottom: 1px solid var(--line); }
.saveas .input { max-width: 260px; }
.saveas label { color: var(--muted); font-size: 12px; }
</style>
