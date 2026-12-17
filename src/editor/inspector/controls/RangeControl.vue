<template>
    <div class="ctl">
        <label :for="id">{{ label }}</label>
        <div class="range-row">
            <input :id="id" type="range" :min="min" :max="max" :step="step" :value="shown" :disabled="auto" @input="onInput" />
            <output :for="id" class="val">{{ auto ? 'auto' : shown + unit }}</output>
        </div>
    </div>
</template>

<script setup lang="ts">
// A slider with its value, bound to a number at a path in the design. `scale` shows the value times that (0.4 as 40%).
// A value of 'auto' (the width) disables the slider.
import { computed, useId } from 'vue';
import { useEditor } from '../../composables/useEditor';
import { getPath } from '../../model/getPath';

const props = withDefaults(defineProps<{ label: string; path: string; min: number; max: number; step: number; unit?: string; replay?: boolean; scale?: number }>(), { unit: '', scale: 1 });
const editor = useEditor();
const id = useId();
const value = computed(() => getPath(editor.design.value, props.path));
const auto = computed(() => value.value === 'auto');
const shown = computed(() => (auto.value ? value.value : Math.round(Number(value.value) * props.scale * 1e6) / 1e6));

function onInput(e: Event) {
    editor.set(props.path, Number((e.target as HTMLInputElement).value) / props.scale, { replay: props.replay });
}
</script>
