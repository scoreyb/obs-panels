<template>
    <label :for="id"><slot /><SyncedInput :id="id" type="number" :min="0" :max="MAX_RADIUS" :aria-label="label" :model-value="String(radii?.[index] ?? '')" @update:model-value="onInput" /></label>
</template>

<script setup lang="ts">
// The radius of one corner (shown when corners are set one by one). The slot is the corner's short name.
import { computed, useId } from 'vue';
import SyncedInput from '../../../ui/components/SyncedInput.vue';
import { MAX_RADIUS } from '../../../shared/design/MAX_RADIUS';
import { useEditor } from '../../composables/useEditor';

const props = defineProps<{ index: number; label: string }>();
const editor = useEditor();
const id = useId();
const radii = computed(() => editor.design.value.shape.corners);

function onInput(text: string) {
    editor.mutate((d) => {
        if (d.shape.corners) d.shape.corners[props.index] = Number(text) || 0;
    });
}
</script>
