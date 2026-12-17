<template>
    <div ref="view" class="view" :class="{ dragging }" :data-mode="editor.mode.value" tabindex="0" aria-label="Stage preview. Click the panel to select it, arrow keys nudge.">
        <div
            ref="stage" class="estage" :style="{ transform: `scale(${scale})`, '--inv': 1 / scale, background }"
            @pointerdown="onDown" @pointermove="onMove" @pointerup="onEnd" @pointercancel="onEnd"
        >
            <PanelRender ref="render" static :panel="editor.preview.value" @fit="onFit" />
            <div class="safe-guide" :style="safeStyle"></div>
            <SnapGuides :guides="guides" />
        </div>
        <Teleport v-if="sliceInfo && panelElement" :to="panelElement">
            <SliceGuides :info="sliceInfo" :slice="design.background.slice" :scale="scale" />
        </Teleport>
        <div class="readout" role="status">X {{ round(offset.x) }} · Y {{ round(offset.y) }} px</div>
        <FitMarker :fit="fit" />
        <div class="stress-tag" :hidden="!editor.stress.value">Stress test: preview only</div>
        <StyleToolbar
            ref="toolbar" :design="design" :target="selected ?? 'panel'" :shown="toolbarShown" :top="toolbarPos.top" :left="toolbarPos.left"
            @target="onTarget" @close="select(null)"
        />
    </div>
</template>

<script setup lang="ts">
// The preview stage: the real renderer (PanelRender) drawing the draft at 1920x1080, scaled into a 16:9 box. The panel can be
// dragged (with snapping guides, Shift for free 1 px moves), nudged with the arrow keys and selected to style it through the
// floating toolbar; a sliced background shows draggable cap lines while the Style tab is open.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { BACKDROPS } from '../../shared/presets/BACKDROPS';
import { sliceRegistry } from '../../view/fit/sliceRegistry';
import type { FitResult } from '../../view/fit/FitResult';
import PanelRender from '../../view/components/PanelRender.vue';
import { useStageScale } from '../../view/composables/useStageScale';
import { useEditor } from '../composables/useEditor';
import { nextSelection } from '../model/nextSelection';
import { tabForTarget } from '../model/tabForTarget';
import { computeSnap } from '../snap/computeSnap';
import type { SnapResult } from '../snap/SnapResult';
import type { ToolbarTarget } from '../ToolbarTarget';
import StyleToolbar from '../toolbar/StyleToolbar.vue';
import FitMarker from './FitMarker.vue';
import SliceGuides from './SliceGuides.vue';
import type { SliceInfo } from './SliceInfo';
import SnapGuides from './SnapGuides.vue';

const SNAP_PX = 8; // screen px
const CLICK_PX = 3;
const TITLE_SEL = '.title, .ticker-label, .badge-centre';
const SUB_SEL = '.subtitle, .body, .list, .ticker-item';
const FRAME_W = 1920;
const FRAME_H = 1080;

interface Drag {
    x: number;
    y: number;
    /** the offset when the drag started */
    ox: number;
    oy: number;
    el: HTMLElement;
    layer: ToolbarTarget;
    moved: boolean;
    /** the panel's position with a zero offset, and its size */
    base: { x: number; y: number };
    size: { w: number; h: number };
}

const editor = useEditor();
const design = editor.design;
const view = ref<HTMLElement | null>(null);
const stage = ref<HTMLElement | null>(null);
const render = ref<InstanceType<typeof PanelRender> | null>(null);
const toolbar = ref<InstanceType<typeof StyleToolbar> | null>(null);

const scale = useStageScale(view, () => placeToolbar());
const selected = ref<ToolbarTarget | null>(null);
const dragging = ref(false);
const guides = ref<SnapResult['guides']>([]);
const fit = shallowRef<FitResult | null>(null);
const sliceInfo = shallowRef<SliceInfo | null>(null);
const panelElement = shallowRef<HTMLElement | null>(null);
const toolbarShown = ref(false);
const toolbarPos = ref({ top: 0, left: 0 });
const offset = ref({ x: design.value.layout.offsetX, y: design.value.layout.offsetY });
let drag: Drag | null = null;

const round = (v: number) => Math.round(v * 10) / 10;
const background = computed(() => (editor.mode.value === 'scene' ? BACKDROPS[design.value.presetId ?? ''] || BACKDROPS.neutral : ''));
const safeStyle = computed(() => {
    const L = design.value.layout;
    const m = L.kind === 'fullframe' ? 0 : L.safeMargin;
    const x = (FRAME_W * m) / 100 + 'px';
    const y = (FRAME_H * m) / 100 + 'px';
    return { left: x, right: x, top: y, bottom: y };
});
const guidesOn = computed(() => editor.tab.value === 'style');

const slotEl = () => render.value?.slot ?? null;
const panelEl = () => slotEl()?.querySelector<HTMLElement>(':scope > .panel') ?? null;

// ---- what the renderer's element gets from here (it is rebuilt on every change, so this runs after each build) ----
function markSelection() {
    const el = panelEl();
    if (!el) return;
    el.classList.toggle('selected', selected.value !== null);
    el.querySelectorAll('.sel-layer').forEach((n) => n.classList.remove('sel-layer'));
    if (selected.value === 'title' || selected.value === 'subtitle') el.querySelector(selected.value === 'title' ? TITLE_SEL : SUB_SEL)?.classList.add('sel-layer');
}
function markFit() {
    panelEl()?.classList.toggle('overflowing', !!fit.value && fit.value.overflow && fit.value.cut);
}
function refreshGuides() {
    const el = panelEl();
    const s = el && sliceRegistry.get(el);
    if (!guidesOn.value || design.value.background.fit !== 'slice' || !el || !s || !s.nat || !s.caps) {
        sliceInfo.value = null;
        return;
    }
    panelElement.value = el;
    sliceInfo.value = { caps: s.caps, nat: s.nat };
}
async function placeToolbar() {
    if (!selected.value || !panelEl() || dragging.value) {
        toolbarShown.value = false;
        return;
    }
    toolbarShown.value = true;
    await nextTick();
    const el = panelEl();
    const tb = toolbar.value?.root;
    if (!el || !tb || !view.value) return;
    const rect = el.getBoundingClientRect();
    const box = view.value.getBoundingClientRect();
    const th = tb.offsetHeight;
    let top = rect.top - box.top - th - 8;
    if (top < 4) top = rect.bottom - box.top + 8;
    top = Math.max(4, Math.min(box.height - th - 4, top));
    toolbarPos.value = { top, left: Math.max(4, Math.min(box.width - tb.offsetWidth - 4, rect.left - box.left)) };
}
function refresh() {
    markSelection();
    markFit();
    refreshGuides();
    placeToolbar();
}

function onFit(result: FitResult) {
    fit.value = result;
    refresh();
}
// the slot shows again when the draft changes after "Preview out"
watch(editor.preview, () => {
    const slot = slotEl();
    if (slot) slot.style.display = '';
});
watch(editor.preview, refresh, { flush: 'post' });
watch([selected, guidesOn], refresh, { flush: 'post' });
watch(() => design.value.layout, (l) => (offset.value = { x: l.offsetX, y: l.offsetY }));

function select(what: ToolbarTarget | null) {
    selected.value = what;
    if (what) view.value?.focus({ preventScroll: true });
}
function onTarget(target: ToolbarTarget) {
    select(target);
    editor.openTab(tabForTarget(target));
}

// ---- preview in / out ----
watch(editor.playTick, () => {
    const r = render.value!;
    r.play(false, false);
    requestAnimationFrame(() => {
        r.play(true, true);
        markSelection();
    });
}, { flush: 'post' });
watch(editor.outTick, () => render.value?.play(false, true));

// ---- pointer: click selects, drag moves ----
function onDown(e: PointerEvent) {
    const t = e.target as Element;
    const el = t.closest<HTMLElement>('.panel');
    if (!el) {
        if (!t.closest('.stoolbar')) select(null);
        return;
    }
    const l = design.value.layout;
    const layer: ToolbarTarget = t.closest(TITLE_SEL) ? 'title' : t.closest(SUB_SEL) ? 'subtitle' : 'panel';
    // the panel's position with a zero offset: offsetLeft/Top ignore transforms and the `translate` offset
    const slot = slotEl()!;
    drag = {
        x: e.clientX, y: e.clientY, ox: l.offsetX, oy: l.offsetY, el, layer, moved: false,
        base: { x: slot.offsetLeft + el.offsetLeft, y: slot.offsetTop + el.offsetTop },
        size: { w: el.offsetWidth, h: el.offsetHeight },
    };
    try {
        stage.value!.setPointerCapture(e.pointerId);
    } catch (err) {
        /* synthetic or already released pointer */
    }
    e.preventDefault();
}

function position(e: PointerEvent, d: Drag) {
    const l = design.value.layout;
    const m = l.kind === 'fullframe' ? 0 : l.safeMargin;
    const r = computeSnap({
        offset: { x: d.ox + (e.clientX - d.x) / scale.value, y: d.oy + (e.clientY - d.y) / scale.value },
        base: d.base,
        size: d.size,
        safe: { x: (FRAME_W * m) / 100, y: (FRAME_H * m) / 100 },
        threshold: SNAP_PX / scale.value,
        shift: e.shiftKey,
        snap: editor.snapOn.value,
    });
    // an axis that has not moved keeps its exact offset (no grid drift)
    if (e.clientX === d.x) r.x = d.ox;
    if (e.clientY === d.y) r.y = d.oy;
    return { x: Math.max(-FRAME_W, Math.min(FRAME_W, r.x)), y: Math.max(-FRAME_H, Math.min(FRAME_H, r.y)), guides: r.guides };
}

function onMove(e: PointerEvent) {
    const d = drag;
    if (!d) return;
    if (!d.moved) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < CLICK_PX) return;
        d.moved = true;
        dragging.value = true;
        toolbarShown.value = false;
    }
    const r = position(e, d);
    d.el.style.translate = `${r.x}px ${r.y}px`;
    editor.setOffset(r.x, r.y, false);
    offset.value = { x: r.x, y: r.y };
    guides.value = r.guides;
}

function onEnd(e: PointerEvent) {
    const d = drag;
    if (!d) return;
    dragging.value = false;
    guides.value = [];
    drag = null;
    if (!d.moved) {
        // clicking the layer that is already selected deselects it (needed for full-frame panels, which leave no empty stage to click)
        select(nextSelection(selected.value, d.layer));
        return;
    }
    const r = position(e, d);
    if (!selected.value) selected.value = 'panel';
    editor.setOffset(r.x, r.y, true);
}

// ---- outside the stage: a click deselects, Escape deselects, arrows nudge ----
function onDocPointerDown(e: PointerEvent) {
    if (!selected.value || !(e.target as Element).closest) return;
    if ((e.target as Element).closest('.estage, .stoolbar, .insp, dialog')) return;
    select(null);
}
function onDocKeyDown(e: KeyboardEvent) {
    if (!selected.value) return;
    if ((e.target as Element).closest?.('input, select, textarea, dialog')) return;
    if (e.key === 'Escape') {
        select(null);
        return;
    }
    const step = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    editor.mutate((des) => {
        des.layout.offsetX += d[0];
        des.layout.offsetY += d[1];
    });
}
onMounted(() => {
    document.addEventListener('pointerdown', onDocPointerDown);
    document.addEventListener('keydown', onDocKeyDown);
});
onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onDocPointerDown);
    document.removeEventListener('keydown', onDocKeyDown);
});
</script>

<style lang="scss">
.view { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: 10px; overflow: hidden; border: 1px solid #262a33; touch-action: none; user-select: none; }
.view[data-mode='checker'] .estage { background: repeating-conic-gradient(#2a2e38 0 25%, #1c1f27 0 50%) 0 0 / 80px 80px !important; }
.estage { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; overflow: hidden; --inv: 2.5; }
.estage .panel { pointer-events: auto; cursor: grab; touch-action: none; }
.view.dragging .panel { cursor: grabbing; }
.safe-guide { position: absolute; border: 4px dashed rgba(245, 185, 71, 0.4); border-radius: 8px; pointer-events: none; z-index: 5; }
.readout { position: absolute; right: 10px; bottom: 8px; font-family: var(--mono); font-size: 11px; background: rgba(0, 0, 0, 0.6); padding: 3px 7px; border-radius: 4px; pointer-events: none; display: block; margin-top: 2px; color: var(--amber); font-variant-numeric: tabular-nums; }
.view:focus { outline: none; }
.view:focus-visible { outline: 1px solid #3a3f4b; outline-offset: -1px; }
.estage .panel.selected { outline: calc(3px * var(--inv)) solid var(--amber); outline-offset: calc(4px * var(--inv)); }
.estage .panel.overflowing::after { content: ''; position: absolute; inset: calc(-10px * var(--inv)); border: calc(3px * var(--inv)) dashed #ef4444; border-radius: calc(var(--inv) * 8px); pointer-events: none; }
.stress-tag { position: absolute; z-index: 8; left: 8px; top: 8px; max-width: calc(100% - 16px); padding: 4px 8px; border-radius: 6px; font: 600 12px var(--mono); }
.stress-tag[hidden] { display: none; }
.stress-tag { left: auto; right: 8px; background: #2a2f3a; border: 1px solid var(--amber); color: var(--amber); }
.estage .sel-layer { outline: calc(2px * var(--inv)) dashed var(--amber); outline-offset: calc(3px * var(--inv)); }
</style>
