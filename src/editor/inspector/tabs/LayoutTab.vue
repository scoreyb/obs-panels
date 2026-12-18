<template>
    <ChipsControl label="Layout" path="layout.kind" :options="[['box', 'Box'], ['ticker', 'Ticker'], ['badge', 'Badge'], ['fullframe', 'Full frame']]" />
    <div class="ctl">
        <span class="label">Anchor</span>
        <div class="anchor-grid" role="group" aria-label="Anchor">
            <button
                v-for="a in ANCHORS" :key="a" type="button" class="anchor-btn" :aria-label="label(a)" :title="label(a)"
                :aria-pressed="layout.anchor === a" @click="editor.mutate((d) => { d.layout = reanchor(d.layout, a); }, { label: 'Anchor' })"
            ></button>
        </div>
    </div>
    <NumberControl label="Offset X" path="layout.offsetX" :min="-1920" :max="1920" :step="8" />
    <NumberControl label="Offset Y" path="layout.offsetY" :min="-1080" :max="1080" :step="8" />
    <AttachControls />
    <RangeControl label="Safe margin" path="layout.safeMargin" :min="0" :max="25" :step="0.5" unit="%" />
    <ChipsControl label="Text align" path="layout.align" :options="[['left', 'Left'], ['center', 'Centre'], ['right', 'Right']]" />
    <ChipsControl label="Vertical" path="layout.valign" :options="[['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']]" />
    <ChipsControl stack label="If text doesn't fit" path="layout.overflow" :options="[['auto', 'Auto'], ['grow', 'Grow'], ['shrink', 'Shrink'], ['clip', 'Clip'], ['scroll', 'Scroll']]" />
    <p class="hint" role="status">
        <template v-if="layout.overflow === 'auto'">Auto uses {{ mode === 'grow' ? 'Grow' : 'Shrink' }} for this background. </template>
        <template v-if="mode === 'grow'">The box grows taller with the text (the height becomes a minimum) up to Max height, 2x the height when 0; then the text shrinks, then is cut off.</template>
        <template v-else-if="mode === 'shrink'">Text scales down until it fits, then is cut off with an ellipsis.</template>
        <template v-else-if="mode === 'clip'">Text is cut off cleanly inside the padding, with an ellipsis.</template>
        <template v-else>Text that is too long moves: one line sideways, longer text upwards. Reduced-motion viewers get Shrink.</template>
    </p>
    <RangeControl v-if="mode === 'shrink'" label="Min text size" path="layout.minScale" :min="40" :max="100" :step="1" unit="%" :scale="100" />
    <NumberControl v-if="mode === 'grow'" label="Max height (0: auto)" path="layout.maxHeight" :min="0" :max="1080" :step="4" />
    <RangeControl v-if="layout.overflow === 'scroll'" label="Scroll speed" path="layout.scrollSpeed" :min="10" :max="300" :step="5" unit=" px/s" />
</template>

<script setup lang="ts">
// The Layout tab: layout kind, anchor and offset, margins, text alignment and what happens when the text does not fit.
import { computed } from 'vue';
import { anchorLabel } from '../../../shared/design/anchorLabel';
import { ANCHORS } from '../../../shared/design/ANCHORS';
import { reanchor } from '../../../shared/design/reanchor';
import { resolveOverflow } from '../../../shared/design/resolveOverflow';
import { useEditor } from '../../composables/useEditor';
import AttachControls from './AttachControls.vue';
import ChipsControl from '../controls/ChipsControl.vue';
import NumberControl from '../controls/NumberControl.vue';
import RangeControl from '../controls/RangeControl.vue';

const editor = useEditor();
/** the dock says "center", the editor "centre" */
const label = (a: string) => anchorLabel(a).replace('center', 'centre');
const layout = computed(() => editor.design.value.layout);
/** what Auto turns into for this background */
const mode = computed(() => resolveOverflow(editor.design.value));
</script>
