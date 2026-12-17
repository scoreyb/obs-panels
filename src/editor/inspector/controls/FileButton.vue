<template>
    <span>
        <input :id="id" ref="picker" type="file" :accept="accept" class="visually-hidden" @change="onChange" />
        <label class="btn btn-small" :for="id" tabindex="0" @keydown.enter.space.prevent="picker?.click()"><slot /></label>
    </span>
</template>

<script setup lang="ts">
// A button that opens a file picker (the input itself is hidden); emits the chosen file.
import { ref, useId } from 'vue';

defineProps<{ accept: string }>();
const emit = defineEmits<{ file: [file: File] }>();
const id = useId();
const picker = ref<HTMLInputElement | null>(null);

function onChange(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) emit('file', file);
}
</script>
