<template>
    <ChipsControl
        wide label="Type" path="background.type" :pick="(v) => setType(v as BgType)"
        :options="[['solid', 'Solid'], ['gradient', 'Gradient'], ['glass', 'Glass'], ['image', 'Image'], ['svg', 'SVG shape'], ['animated-svg', 'Animated SVG'], ['gif', 'GIF / loop']]"
    />
    <ChipsControl v-if="svgType" label="Shape" path="shape.clip" :options="[['ribbon', 'Ribbon'], ['blob', 'Blob'], ['none', 'Custom SVG']]" />
    <ChipsControl v-if="imageType" label="Fit" path="background.fit" :options="[['cover', 'Cover'], ['contain', 'Contain'], ['stretch', 'Stretch'], ['slice', 'Slice']]" />
    <ChipsControl v-if="customSvg" label="Fit" path="background.fit" :options="[['stretch', 'Stretch'], ['contain', 'Contain'], ['cover', 'Cover'], ['slice', 'Slice']]" />
    <div v-if="sliced" class="slice-box">
        <p class="hint">Slice: the edges keep their shape and only the middle stretches. Text stays inside the middle. Drag the blue lines on the stage, or type percentages of the artwork.</p>
        <NumberControl label="Top %" path="background.slice.top" :min="0" :max="49" :step="1" />
        <NumberControl label="Right %" path="background.slice.right" :min="0" :max="49" :step="1" />
        <NumberControl label="Bottom %" path="background.slice.bottom" :min="0" :max="49" :step="1" />
        <NumberControl label="Left %" path="background.slice.left" :min="0" :max="49" :step="1" />
    </div>
    <ColourControl label="Fill" path="background.colour" />
    <ColourControl v-if="b.type === 'gradient' || design.layout.kind === 'badge'" label="Second colour" path="background.colour2" />
    <RangeControl v-if="b.type === 'gradient'" label="Angle" path="background.angle" :min="0" :max="360" :step="5" unit="°" />
    <RangeControl label="Opacity" path="background.opacity" :min="0" :max="100" :step="1" unit="%" />
    <div v-if="imageType" class="ctl">
        <span class="label">Source</span>
        <div class="inline">
            <FileButton accept="image/*" @file="onImage">Upload image or GIF…</FileButton>
            <button type="button" class="btn btn-small btn-quiet" @click="editor.set('background.image', '')">Remove</button>
            <span class="mono-val">
                <template v-if="b.image">Image set</template>
                <template v-else>No image</template>
            </span>
        </div>
    </div>
    <div v-if="customSvg" class="ctl stack">
        <span class="label">Custom SVG</span>
        <SyncedInput multiline :rows="6" class="mono" aria-label="Custom SVG markup" placeholder="<svg viewBox=&quot;0 0 320 120&quot;>…</svg>" :spellcheck="false" :model-value="b.svg" @update:model-value="onSvg" />
        <div class="inline">
            <FileButton accept=".svg,image/svg+xml" @file="onSvgFile">Load .svg…</FileButton>
            <span class="hint">Animate with the classes a-dash, a-glow, a-spin, a-drift (needs Loop on).</span>
        </div>
    </div>
    <ToggleControl v-if="imageType" label="Scrim (darken for text)" path="background.scrim" />
    <ColourControl label="Accent" path="accent" />
    <p class="note" role="status" :hidden="!note">
        <template v-if="note?.kind === 'too-big'">That file is {{ note.mb }} MB; the limit is 8 MB.</template>
        <template v-else-if="note?.kind === 'large'">Large file ({{ note.mb }} MB). Big images fill browser storage and can slow OBS; consider a smaller one.</template>
        <template v-else-if="note?.kind === 'not-svg'">That is not usable SVG (it must start with &lt;svg&gt;) so it was ignored.</template>
        <template v-else-if="note?.kind === 'cleaned'">Some unsafe parts (scripts, event handlers, external links) were removed.</template>
    </p>
</template>

<script setup lang="ts">
// The Style tab: the background (type, fit and slice, colours, opacity, image or custom SVG) and the accent colour.
import { computed, ref } from 'vue';
import SyncedInput from '../../../ui/components/SyncedInput.vue';
import { fileToDataUrl } from '../../../shared/files/fileToDataUrl';
import type { BgType } from '../../../shared/design/BgType';
import { defaultFit } from '../../../shared/design/defaultFit';
import { guardSvg } from '../../../shared/svg/guardSvg';
import { useEditor } from '../../composables/useEditor';
import ChipsControl from '../controls/ChipsControl.vue';
import ColourControl from '../controls/ColourControl.vue';
import FileButton from '../controls/FileButton.vue';
import NumberControl from '../controls/NumberControl.vue';
import RangeControl from '../controls/RangeControl.vue';
import ToggleControl from '../controls/ToggleControl.vue';

type Note = { kind: 'too-big' | 'large'; mb: string } | { kind: 'not-svg' | 'cleaned' } | null;

const MAX_FILE = 8 * 1024 * 1024;
const WARN_FILE = 2.5 * 1024 * 1024;
const editor = useEditor();
const design = editor.design;
const b = computed(() => design.value.background);
const note = ref<Note>(null);

const IMAGE_TYPES: BgType[] = ['image', 'gif'];
const SVG_TYPES: BgType[] = ['svg', 'animated-svg'];
const svgType = computed(() => SVG_TYPES.includes(b.value.type));
const imageType = computed(() => IMAGE_TYPES.includes(b.value.type));
const customSvg = computed(() => svgType.value && design.value.shape.clip === 'none');
const sliced = computed(() => b.value.fit === 'slice' && (imageType.value || customSvg.value));

/** switching type resets what only makes sense for the old one (the fit, the shape) */
function setType(type: BgType) {
    editor.mutate((d) => {
        if (IMAGE_TYPES.includes(type) !== IMAGE_TYPES.includes(d.background.type)) d.background.fit = defaultFit(type);
        d.background.type = type;
        if (SVG_TYPES.includes(type)) {
            if (d.shape.clip === 'none' && !d.background.svg) d.shape.clip = 'ribbon';
        } else d.shape.clip = 'none';
    }, { label: 'Background type' });
}

/** false (and a note) when the file is too big; a note for a big one that is still accepted */
function sizeOk(f: File): boolean {
    const mb = (f.size / 1048576).toFixed(1);
    if (f.size > MAX_FILE) {
        note.value = { kind: 'too-big', mb };
        return false;
    }
    note.value = f.size > WARN_FILE ? { kind: 'large', mb } : null;
    return true;
}

async function onImage(f: File) {
    if (!sizeOk(f)) return;
    try {
        editor.set('background.image', await fileToDataUrl(f));
    } catch (err) {
        editor.fail({ kind: 'text', message: (err as Error).message });
    }
}

function onSvg(raw: string) {
    const guarded = guardSvg(raw);
    note.value = raw.trim() && !guarded ? { kind: 'not-svg' } : guarded && guarded !== raw.trim() ? { kind: 'cleaned' } : null;
    editor.set('background.svg', raw);
}

async function onSvgFile(f: File) {
    if (sizeOk(f)) onSvg(await f.text());
}
</script>
