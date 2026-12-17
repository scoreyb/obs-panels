<template>
    <ChipsControl label="In" path="animation.in" replay :options="IN" />
    <SelectControl label="Out" path="animation.out" :options="[['mirror', 'Mirror of in'], ...IN]" />
    <RangeControl label="Duration" path="animation.duration" :min="0" :max="3000" :step="50" unit=" ms" replay />
    <ChipsControl label="Easing" path="animation.easing" replay :options="[['expo-out', 'Expo out'], ['spring', 'Spring'], ['linear', 'Linear'], ['ease', 'Ease']]" />
    <RangeControl label="Stagger" path="animation.stagger" :min="0" :max="400" :step="10" unit=" ms" replay />
    <ToggleControl label="Loop (decorative motion)" path="animation.loop" />
    <RangeControl v-if="editor.design.value.layout.kind === 'ticker'" label="Ticker speed" path="animation.tickerSpeed" :min="20" :max="600" :step="10" unit=" px/s" />
</template>

<script setup lang="ts">
// The Motion tab: how the panel comes in and goes out, and the ticker's speed.
import { useEditor } from '../../composables/useEditor';
import ChipsControl from '../controls/ChipsControl.vue';
import RangeControl from '../controls/RangeControl.vue';
import SelectControl from '../controls/SelectControl.vue';
import ToggleControl from '../controls/ToggleControl.vue';

const editor = useEditor();
const IN: [string, string][] = [['slide', 'Slide'], ['wipe', 'Wipe'], ['fade', 'Fade'], ['pop', 'Pop'], ['zoom', 'Zoom'], ['rise', 'Rise'], ['none', 'None']];
</script>
