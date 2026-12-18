<template>
    <div ref="root" class="stoolbar" role="toolbar" aria-label="Style the selected layer" :hidden="!shown" :style="{ top: top + 'px', left: left + 'px' }">
        <div class="tb-head">
            <div class="tb-targets" role="group" aria-label="Style which part">
                <button v-for="id in TARGETS" :key="id" type="button" class="tb-target" :aria-pressed="target === id" @click="emit('target', id)">
                    <template v-if="id === 'panel'">Panel</template>
                    <template v-else-if="id === 'title'">Title</template>
                    <template v-else>Subtitle</template>
                </button>
            </div>
            <button type="button" class="tb-btn tb-close" aria-label="Deselect (Esc)" title="Deselect (Esc)" @click="emit('close')">
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </button>
        </div>
        <div class="tb-section" role="group" aria-label="Panel style" :hidden="target !== 'panel'">
            <ToolbarCapsule label="Background">
                <ToolbarIcon name="bucket" label="Background" />
                <ToolbarSwatch label="Background colour" :value="design.background.colour" @set="editor.mutate((d) => (d.background.colour = $event), { label: 'Fill colour' })" />
            </ToolbarCapsule>
            <ToolbarCapsule label="Border">
                <ToolbarIcon name="border" label="Border" />
                <ToolbarSwatch label="Border colour" :value="design.shape.border.colour" @set="setBorderColour" />
                <ToolbarStepper label="Border thickness" :value="design.shape.border.width" :min="0" :max="40" unit="px" @set="setBorderWidth" />
            </ToolbarCapsule>
            <ToolbarCapsule label="Corner radius">
                <ToolbarIcon name="radius" label="Corner radius" />
                <ToolbarStepper label="Corner radius" :value="design.shape.corners ? design.shape.corners[0] : design.shape.radius" :min="0" :max="MAX_RADIUS" unit="px" :step="2" @set="setRadius" />
            </ToolbarCapsule>
        </div>
        <div class="tb-section" role="group" aria-label="Text style" :hidden="target === 'panel'">
            <ToolbarCapsule label="Font">
                <select class="tb-select" aria-label="Font" :value="design.type[keys.font]" @change="editor.mutate((d) => (d.type[keys.font] = ($event.target as HTMLSelectElement).value as FontId), { label: 'Font' })">
                    <option v-for="(f, id) in FONTS" :key="id" :value="id">{{ f.label }}</option>
                </select>
            </ToolbarCapsule>
            <ToolbarCapsule label="Text size">
                <span class="tb-glyph" aria-hidden="true">Aa</span>
                <ToolbarStepper label="Text size" :value="design.type[keys.size]" :min="8" :max="300" unit="px" :step="2" @set="editor.mutate((d) => (d.type[keys.size] = Math.min(keys.max, $event)), { label: 'Text size' })" />
            </ToolbarCapsule>
            <ToolbarCapsule label="Text colour">
                <span class="tb-glyph tb-glyph-a" aria-hidden="true" :style="{ '--u': normalizeHex(design.type[keys.colour]) ?? '#ffffff' }">A</span>
                <ToolbarSwatch label="Text colour" :value="design.type[keys.colour]" @set="editor.mutate((d) => (d.type[keys.colour] = $event), { label: 'Text colour' })" />
            </ToolbarCapsule>
            <ToolbarCapsule label="Text style">
                <ToolbarToggle class="tb-b" label="Bold" :pressed="design.type[keys.weight] >= 700" @set="editor.mutate((d) => (d.type[keys.weight] = $event ? 700 : 400), { label: 'Bold' })">B</ToolbarToggle>
                <ToolbarToggle class="tb-i" label="Italic" :pressed="design.type[keys.italic]" @set="editor.mutate((d) => (d.type[keys.italic] = $event), { label: 'Italic' })">I</ToolbarToggle>
                <ToolbarToggle label="Uppercase" :pressed="design.type[keys.upper]" @set="editor.mutate((d) => (d.type[keys.upper] = $event), { label: 'Uppercase' })">AA</ToolbarToggle>
            </ToolbarCapsule>
        </div>
    </div>
</template>

<script setup lang="ts">
// The floating toolbar over the stage for the selected panel or text layer. The Panel / Title / Subtitle switch follows clicks on the
// stage (and can be clicked); the controls are grouped by property into capsules. Editor-only: it lives outside the rendered
// panel and never reaches the view, thumbnails or exports.
import { computed, ref } from 'vue';
import type { Design } from '../../shared/design/Design';
import { FONTS } from '../../shared/design/FONTS';
import type { FontId } from '../../shared/design/FontId';
import { MAX_RADIUS } from '../../shared/design/MAX_RADIUS';
import { useEditor } from '../composables/useEditor';
import { normalizeHex } from '../model/normalizeHex';
import { textKeysFor } from '../model/textKeysFor';
import type { ToolbarTarget } from '../ToolbarTarget';
import ToolbarCapsule from './ToolbarCapsule.vue';
import ToolbarIcon from './ToolbarIcon.vue';
import ToolbarStepper from './ToolbarStepper.vue';
import ToolbarSwatch from './ToolbarSwatch.vue';
import ToolbarToggle from './ToolbarToggle.vue';

const props = defineProps<{ design: Design; target: ToolbarTarget; shown: boolean; top: number; left: number }>();
const emit = defineEmits<{ target: [target: ToolbarTarget]; close: [] }>();
const editor = useEditor();
const TARGETS: ToolbarTarget[] = ['panel', 'title', 'subtitle'];
const root = ref<HTMLElement | null>(null);
const keys = computed(() => textKeysFor(props.target));

/** picking a border colour on a panel without a border gives it one */
function setBorderColour(colour: string) {
    editor.mutate((d) => {
        d.shape.border.colour = colour;
        if (d.shape.border.width === 0) {
            d.shape.border.width = 6;
            if (d.shape.border.sides === 'none') d.shape.border.sides = 'all';
        }
    });
}
function setBorderWidth(width: number) {
    editor.mutate((d) => {
        d.shape.border.width = width;
        if (width > 0 && d.shape.border.sides === 'none') d.shape.border.sides = 'all';
    });
}
function setRadius(radius: number) {
    editor.mutate((d) => {
        d.shape.radius = radius;
        d.shape.corners = null;
    });
}
defineExpose({ root });
</script>

<style lang="scss">
.stoolbar { position: absolute; z-index: 9; width: max-content; display: flex; flex-direction: column; align-items: stretch; gap: 8px; padding: 8px; background: #15171d; border: 1px solid var(--line-2); border-radius: 8px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5); max-width: calc(100% - 8px); font-size: 12px; }
.stoolbar[hidden] { display: none; }
.tb-section { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.tb-section[hidden] { display: none; }
.tb-head { display: flex; align-items: center; gap: 8px; }
.tb-targets { display: inline-flex; gap: 2px; padding: 2px; background: #0d0f13; border: 1px solid var(--line); border-radius: 8px; }
.tb-target { min-height: 28px; padding: 0 12px; border: 0; border-radius: 6px; background: transparent; color: var(--muted); font-size: 12px; cursor: pointer; }
.tb-target:hover { color: var(--text); }
.tb-target[aria-pressed='true'] { background: #2a2f3a; color: var(--amber); }
.tb-cap { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 4px 0 8px; background: #111318; border: 1px solid var(--line-2); border-radius: 8px; }
.tb-cap > .tb-select { border-color: transparent; background: transparent; margin-left: -4px; }
.tb-glyph { font: 600 13px var(--head); color: var(--muted); min-width: 18px; text-align: center; }
.tb-glyph-a { text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 2px; text-decoration-color: var(--u, #fff); }
.tb-icon { display: inline-flex; align-items: center; color: var(--muted); }
.tb-group { display: inline-flex; align-items: center; gap: 2px; }
.tb-btn { min-width: 32px; height: 32px; padding: 0 6px; background: var(--card-2); border: 1px solid var(--line-2); border-radius: 6px; color: var(--text); font-size: 13px; }
.tb-btn[aria-pressed='true'] { background: #2a2f3a; border-color: var(--amber); color: var(--amber); }
.tb-b { font-weight: 700; }
.tb-i { font-style: italic; font-family: serif; }
.tb-colour { width: 32px; height: 32px; padding: 0; border: 1px solid var(--line-2); border-radius: 6px; background: none; }
.tb-select, .tb-num { height: 32px; background: var(--input); border: 1px solid var(--input-line); border-radius: 6px; padding: 0 6px; }
.tb-num { width: 52px; text-align: right; font: 12px var(--mono); color: var(--text); -moz-appearance: textfield; }
.tb-num::-webkit-inner-spin-button, .tb-num::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.tb-unit { font: 11px var(--mono); color: var(--muted); margin: 0 2px 0 -1px; }
.tb-btn { touch-action: none; user-select: none; }
.tb-close { margin-left: auto; min-width: 28px; height: 28px; background: transparent; border-color: transparent; color: var(--muted); }
.tb-close:hover { color: var(--text); }
</style>
