<template>
    <SelectControl label="Title font" path="type.titleFont" :options="fonts" />
    <SelectControl label="Body font" path="type.bodyFont" :options="fonts" />
    <NumberControl label="Title size" path="type.titleSize" :min="8" :max="300" :step="2" />
    <NumberControl label="Body size" path="type.subtitleSize" :min="8" :max="200" :step="2" />
    <SelectControl label="Title weight" path="type.titleWeight" :options="weights" />
    <SelectControl label="Body weight" path="type.subtitleWeight" :options="weights" />
    <ColourControl label="Title colour" path="type.titleColour" />
    <ColourControl label="Body colour" path="type.subtitleColour" />
    <ToggleControl label="Uppercase title" path="type.uppercase" />
    <ToggleControl label="Uppercase body" path="type.subtitleUppercase" />
    <ToggleControl label="Italic title" path="type.titleItalic" />
    <ToggleControl label="Italic body" path="type.subtitleItalic" />
    <RangeControl label="Letter spacing" path="type.letterSpacing" :min="0" :max="0.3" :step="0.01" unit="em" />
</template>

<script setup lang="ts">
// The Text tab: fonts, sizes, weights, colours and styles of the title and the body.
import { FONTS } from '../../../shared/design/FONTS';
import ColourControl from '../controls/ColourControl.vue';
import NumberControl from '../controls/NumberControl.vue';
import RangeControl from '../controls/RangeControl.vue';
import SelectControl from '../controls/SelectControl.vue';
import ToggleControl from '../controls/ToggleControl.vue';

const fonts: [string, string][] = Object.entries(FONTS).map(([id, f]) => [id, f.label]);
const weights: [number, string][] = [[400, 'Regular'], [500, 'Medium'], [600, 'Semibold'], [700, 'Bold']];
</script>
