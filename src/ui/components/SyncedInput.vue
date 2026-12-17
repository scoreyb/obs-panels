<template>
    <textarea v-if="multiline" ref="el" class="input" :rows="rows" :value="draft" @input="onInput" />
    <input v-else ref="el" class="input" :type="type" :value="draft" @input="onInput" />
</template>

<script setup lang="ts">
// A text box for a value kept in the shared state. It follows outside changes (the editor in another tab changed the
// text) but never while it has focus, so what is being typed is not rewritten (a trimmed name, a list's blank lines).
import { ref, watch } from 'vue';

const props = withDefaults(defineProps<{ modelValue: string; multiline?: boolean; rows?: number; type?: string }>(), { multiline: false, rows: 3, type: 'text' });
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const el = ref<HTMLInputElement | HTMLTextAreaElement | null>(null);
const draft = ref(props.modelValue);

watch(() => props.modelValue, (value) => {
    if (document.activeElement !== el.value) draft.value = value;
});

function onInput(e: Event) {
    draft.value = (e.target as HTMLInputElement).value;
    emit('update:modelValue', draft.value);
}
</script>
