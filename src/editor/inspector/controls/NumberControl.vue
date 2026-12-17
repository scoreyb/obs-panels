<template>
    <div class="ctl">
        <label :for="id">{{ label }}</label>
        <SyncedInput :id="id" type="number" :min="min" :max="max" :step="step" :model-value="String(value)" @update:model-value="onInput" />
    </div>
</template>

<script setup lang="ts">
// A number box bound to a path in the design. Only complete numbers are applied, and the box is not rewritten while it has focus.
import { computed, useId } from 'vue';
import SyncedInput from '../../../ui/components/SyncedInput.vue';
import { useEditor } from '../../composables/useEditor';
import { getPath } from '../../model/getPath';

const props = withDefaults(defineProps<{ label: string; path: string; min: number; max: number; step?: number; replay?: boolean }>(), { step: 1 });
const editor = useEditor();
const id = useId();
const value = computed(() => getPath(editor.design.value, props.path));

function onInput(text: string) {
    const n = Number(text);
    if (text !== '' && Number.isFinite(n)) editor.set(props.path, n, { replay: props.replay });
}
</script>
