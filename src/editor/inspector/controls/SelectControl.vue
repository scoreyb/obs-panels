<template>
    <div class="ctl">
        <label :for="id">{{ label }}</label>
        <select :id="id" class="input" :value="String(value)" @change="onChange">
            <option v-for="[v, text] in options" :key="v" :value="v">{{ text }}</option>
        </select>
    </div>
</template>

<script setup lang="ts">
// A drop-down bound to a path in the design; numeric option values are stored as numbers.
import { computed, useId } from 'vue';
import { useEditor } from '../../composables/useEditor';
import { getPath } from '../../model/getPath';

const props = defineProps<{ label: string; path: string; options: [string | number, string][] }>();
const editor = useEditor();
const id = useId();
const value = computed(() => getPath(editor.design.value, props.path));

function onChange(e: Event) {
    const v = (e.target as HTMLSelectElement).value;
    editor.set(props.path, isNaN(Number(v)) ? v : Number(v));
}
</script>
