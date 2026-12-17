<template>
    <RangeControl label="Corners" path="shape.radius" :min="0" :max="MAX_RADIUS" :step="1" unit="px" />
    <div class="ctl">
        <span class="label"></span>
        <div class="seg-row">
            <button type="button" class="btn seg-btn" @click="editor.mutate((d) => { d.shape.radius = 0; d.shape.corners = null; })">Square</button>
            <button type="button" class="btn seg-btn" @click="editor.mutate((d) => { d.shape.radius = MAX_RADIUS; d.shape.corners = null; })">Pill ends</button>
        </div>
    </div>
    <div class="ctl">
        <label for="per-corner">Per corner</label>
        <label class="switch" for="per-corner"><input id="per-corner" type="checkbox" :checked="design.shape.corners !== null" @change="onPerCorner" /><span>On</span></label>
    </div>
    <div v-if="design.shape.corners !== null" class="corners">
        <CornerField :index="0" label="Top left radius">TL</CornerField>
        <CornerField :index="1" label="Top right radius">TR</CornerField>
        <CornerField :index="2" label="Bottom right radius">BR</CornerField>
        <CornerField :index="3" label="Bottom left radius">BL</CornerField>
    </div>
    <div class="ctl">
        <label for="auto-width">Auto width</label>
        <label class="switch" for="auto-width"><input id="auto-width" type="checkbox" :checked="design.layout.width === 'auto'" @change="editor.set('layout.width', ($event.target as HTMLInputElement).checked ? 'auto' : 34)" /><span>On</span></label>
    </div>
    <RangeControl label="Width" path="layout.width" :min="5" :max="100" :step="1" unit="%" />
    <NumberControl label="Height (0: auto)" path="layout.height" :min="0" :max="1080" :step="4" />
    <NumberControl label="Padding X" path="layout.paddingX" :min="0" :max="400" :step="2" />
    <NumberControl label="Padding Y" path="layout.paddingY" :min="0" :max="400" :step="2" />
    <RangeControl label="Border" path="shape.border.width" :min="0" :max="40" :step="1" unit="px" />
    <ColourControl label="Border colour" path="shape.border.colour" />
    <ChipsControl label="Border sides" path="shape.border.sides" :options="[['left', 'Left'], ['all', 'All'], ['bottom', 'Bottom'], ['none', 'None']]" />
    <ToggleControl label="Shadow" path="shape.shadow" />
</template>

<script setup lang="ts">
// The Shape tab: corner rounding (also per corner), size and padding, and the border and shadow.
import { MAX_RADIUS } from '../../../shared/design/MAX_RADIUS';
import { useEditor } from '../../composables/useEditor';
import ChipsControl from '../controls/ChipsControl.vue';
import ColourControl from '../controls/ColourControl.vue';
import CornerField from '../controls/CornerField.vue';
import NumberControl from '../controls/NumberControl.vue';
import RangeControl from '../controls/RangeControl.vue';
import ToggleControl from '../controls/ToggleControl.vue';

const editor = useEditor();
const design = editor.design;

function onPerCorner(e: Event) {
    const on = (e.target as HTMLInputElement).checked;
    editor.mutate((d) => {
        if (on) d.shape.corners = [d.shape.radius, d.shape.radius, d.shape.radius, d.shape.radius];
        else {
            d.shape.radius = d.shape.corners ? d.shape.corners[0] : d.shape.radius;
            d.shape.corners = null;
        }
    });
}
</script>
