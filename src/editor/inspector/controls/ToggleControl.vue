<template>
    <div class="ctl">
        <span class="label">{{ label }}</span>
        <label class="switch" :for="id">
            <input :id="id" type="checkbox" :checked="!!value" @change="editor.set(path, ($event.target as HTMLInputElement).checked, { replay })" />
            <span>On</span>
        </label>
    </div>
</template>

<script setup lang="ts">
// An on/off switch bound to a boolean at a path in the design.
import { computed, useId } from 'vue';
import { useEditor } from '../../composables/useEditor';
import { getPath } from '../../model/getPath';

const props = defineProps<{ label: string; path: string; replay?: boolean }>();
const editor = useEditor();
const id = useId();
const value = computed(() => getPath(editor.design.value, props.path));
</script>
