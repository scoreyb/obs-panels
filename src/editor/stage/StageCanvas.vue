<template>
    <div ref="view" class="view" :class="{ dragging }" :data-mode="editor.mode.value" tabindex="0" aria-label="Stage preview. Click the panel to select it, arrow keys nudge.">
        <div
            ref="stage" class="estage" :class="{ 'ghosts-live': editor.groupMode }" :style="{ transform: `scale(${scale})`, '--inv': 1 / scale, background }"
            @pointerdown="onDown" @pointermove="onMove" @pointerup="onEnd" @pointercancel="onEnd"
        >
            <PanelRender
                v-for="g in shownGhosts" :key="g.key" :ref="(el) => setGhostRender(g.panel.id, el)" class="ghost" :class="{ 'ghost-off': !ghostIsOn(g.key) }" :data-ghost="g.key" :title="editor.groupMode ? 'Edit ' + g.name : undefined" static :scroll="false" :ticking="false" keep-layout
                :panel="g.panel" :z-index="1" :place="attachPlace(g.panel, layout.placements.value)" @built="layout.refresh()"
            />
            <PanelRender
                ref="render" static :panel="editor.preview.value" :force-state="editor.previewState.value" :z-index="2" :place="attachPlace(editor.preview.value, layout.placements.value)"
                @fit="onFit" @built="layout.refresh()"
            />
            <div class="safe-guide" :style="safeStyle"></div>
            <SnapGuides :guides="guides" />
            <div v-if="gapHandle && !dragging" class="gap-handle" :class="gapHandle.vertical ? 'gap-v' : 'gap-h'" :style="gapHandle.style">
                <button
                    type="button" class="gap-pill" :title="'Gap between this panel and ' + gapHandle.target + ': click to edit, drag to change'" :aria-label="'Gap ' + gapHandle.gap + ' px'"
                    @pointerdown.stop.prevent="onGapDown" @pointermove="onGapMove" @pointerup="onGapUp" @pointercancel="onGapUp" @keydown.enter="editor.openTab('layout')"
                >Gap {{ gapHandle.gap }} px</button>
            </div>
        </div>
        <Teleport v-if="sliceInfo && panelElement" :to="panelElement">
            <SliceGuides :info="sliceInfo" :slice="design.background.slice" :scale="scale" />
        </Teleport>
        <div class="readout" role="status">
            <template v-if="design.layout.attach">attached · gap {{ design.layout.attach.gap }}</template>
            <template v-else>X {{ round(offset.x) }} · Y {{ round(offset.y) }} px<template v-if="editor.anchorNote.value"> · anchor {{ anchorLabel(editor.anchorNote.value) }}</template></template>
        </div>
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
import { anchorLabel } from '../../shared/design/anchorLabel';
import { BACKDROPS } from '../../shared/presets/BACKDROPS';
import { sliceRegistry } from '../../view/fit/sliceRegistry';
import type { FitResult } from '../../view/fit/FitResult';
import PanelRender from '../../view/components/PanelRender.vue';
import { useStageScale } from '../../view/composables/useStageScale';
import { useEditor } from '../composables/useEditor';
import { nextSelection } from '../model/nextSelection';
import { tabForTarget } from '../model/tabForTarget';
import { attachPlace } from '../../view/attachPlace';
import { useAttachLayout } from '../../view/composables/useAttachLayout';
import { ghostTargets } from '../snap/ghostTargets';
import { inferAttach } from '../snap/inferAttach';
import type { Ghost } from '../Ghost';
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

// ---- ghosts: the other panels of the group (or dock panels), dimmed; the draft is laid out against them ----
const ghostRenders = new Map<string, InstanceType<typeof PanelRender>>();
const setGhostRender = (id: string, el: unknown) => (el ? ghostRenders.set(id, el as InstanceType<typeof PanelRender>) : ghostRenders.delete(id));
/** in a group every other member is always shown */
const ghostIsOn = (key: string) => editor.groupMode || editor.ghostOn.value.includes(key);
/** the ghosts that are drawn: the toggled ones, the members of a group (the draft may hang off any of them, directly or through others) and the one the draft is attached to */
const shownGhosts = computed<Ghost[]>(() =>
    editor.ghosts.value.filter((g) => ghostIsOn(g.key) || !g.key.startsWith('panel:') || g.key === design.value.layout.attach?.to),
);
const layout = useAttachLayout(
    () => [
        { id: 'draft', group: 'stage', key: editor.draftKey.value, attach: design.value.layout.attach ?? null, offset: { x: design.value.layout.offsetX, y: design.value.layout.offsetY }, slot: () => slotEl() },
        ...shownGhosts.value.map((g) => ({
            id: g.panel.id,
            group: 'stage',
            key: g.key,
            attach: g.panel.design.layout.attach ?? null,
            offset: { x: g.panel.design.layout.offsetX, y: g.panel.design.layout.offsetY },
            slot: () => ghostRenders.get(g.panel.id)?.slot ?? null,
        })),
    ],
    () => stage.value,
);
/** the frame boxes of the ghosts that are toggled on (what the draft snaps to) */
const ghostBoxes = () =>
    shownGhosts.value.filter((g) => ghostIsOn(g.key)).flatMap((g) => {
        const p = layout.placements.value.get(g.panel.id);
        return p ? [{ key: g.key, x: p.x, y: p.y, w: p.w, h: p.h }] : [];
    });
watch(layout.placements, (m) => {
    const p = m.get('draft');
    editor.resolvedBox.value = p ? { x: p.x, y: p.y, w: p.w, h: p.h } : null;
});
watch([shownGhosts, () => design.value.layout], () => nextTick(layout.refresh));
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
    layout.refresh();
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

// ---- the gap between the draft and what it is attached to: a label on the stage you can click (opens the Layout tab) or drag ----
const gapHandle = computed(() => {
    const a = design.value.layout.attach;
    const me = layout.placements.value.get('draft');
    const g = a && editor.ghosts.value.find((x) => x.key === a.to);
    const t = g && layout.placements.value.get(g.panel.id);
    if (!a || !me || !t) return null;
    const mid = (a0: number, a1: number, b0: number, b1: number) => (Math.max(a0, b0) < Math.min(a1, b1) ? (Math.max(a0, b0) + Math.min(a1, b1)) / 2 : (a0 + a1) / 2);
    const vertical = a.side === 'above' || a.side === 'below';
    const from = a.side === 'above' ? me.y + me.h : a.side === 'below' ? t.y + t.h : a.side === 'left' ? me.x + me.w : t.x + t.w;
    const to = a.side === 'above' ? t.y : a.side === 'below' ? me.y : a.side === 'left' ? t.x : me.x;
    const cross = vertical ? mid(me.x, me.x + me.w, t.x, t.x + t.w) : mid(me.y, me.y + me.h, t.y, t.y + t.h);
    const lo = Math.min(from, to);
    const len = Math.abs(to - from);
    const style = vertical ? { left: cross + 'px', top: lo + 'px', height: len + 'px' } : { top: cross + 'px', left: lo + 'px', width: len + 'px' };
    return { vertical, style, gap: a.gap, target: g.name, side: a.side };
});
let gapDrag: { x: number; y: number; gap: number } | null = null;
function onGapDown(e: PointerEvent) {
    gapDrag = { x: e.clientX, y: e.clientY, gap: design.value.layout.attach?.gap ?? 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
}
function onGapMove(e: PointerEvent) {
    const d = gapDrag;
    const h = gapHandle.value;
    if (!d || !h) return;
    // moving the pointer away from the target widens the gap
    const dx = (e.clientX - d.x) / scale.value;
    const dy = (e.clientY - d.y) / scale.value;
    const moved = { above: -dy, below: dy, left: -dx, right: dx }[h.side];
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < CLICK_PX) return;
    editor.set('layout.attach.gap', Math.round(d.gap + moved));
}
function onGapUp(e: PointerEvent) {
    const d = gapDrag;
    gapDrag = null;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < CLICK_PX) editor.openTab('layout');
}

// ---- pointer: click selects, drag moves ----
function onDown(e: PointerEvent) {
    const t = e.target as Element;
    const ghost = t.closest<HTMLElement>('.ghost');
    if (ghost) {
        // a dimmed member: clicking it opens it for editing (only in a group; other ghosts are just for positioning)
        if (editor.groupMode && ghost.dataset.ghost) {
            e.preventDefault();
            editor.switchMember(ghost.dataset.ghost);
        }
        return;
    }
    const el = t.closest<HTMLElement>('.panel');
    if (!el) {
        if (!t.closest('.stoolbar')) select(null);
        return;
    }
    const l = design.value.layout;
    const layer: ToolbarTarget = t.closest(TITLE_SEL) ? 'title' : t.closest(SUB_SEL) ? 'subtitle' : 'panel';
    // the panel's position with a zero offset: offsetLeft/Top ignore transforms and the `translate` offset
    const slot = slotEl()!;
    // an attached panel is dragged from where it is attached now
    const held = attachPlace(editor.preview.value, layout.placements.value) || null;
    editor.anchorNote.value = null;
    drag = {
        x: e.clientX, y: e.clientY, ox: held ? held.x : l.offsetX, oy: held ? held.y : l.offsetY, el, layer, moved: false,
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
        ghosts: ghostTargets(ghostBoxes(), l.attach),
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
    editor.setOffset(r.x, r.y, false);
    const box = { x: d.base.x + r.x, y: d.base.y + r.y, w: d.size.w, h: d.size.h };
    // dropped with an edge snapped to a ghost's opposite edge: attached to it (Shift, or snapping off, never attaches)
    const attach = !e.shiftKey && editor.snapOn.value && r.guides.some((g) => g.kind === 'ghost') ? inferAttach(box, ghostBoxes(), design.value.layout.attach) : null;
    editor.settle(box, attach);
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
    if (design.value.layout.attach) return; // an attached panel is moved by dragging it away or by its gap
    const step = e.shiftKey ? 10 : 1;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    editor.mutate((des) => {
        des.layout.offsetX += d[0];
        des.layout.offsetY += d[1];
    }, { label: 'Nudge', key: 'nudge' });
}
/** when the arrow key is let go, the panel may belong to another anchor now */
function onDocKeyUp(e: KeyboardEvent) {
    if (!selected.value || design.value.layout.attach || !e.key.startsWith('Arrow') || (e.target as Element).closest?.('input, select, textarea, dialog')) return;
    const el = panelEl();
    const slot = slotEl();
    if (!el || !slot) return;
    const l = design.value.layout;
    editor.settle({ x: slot.offsetLeft + el.offsetLeft + l.offsetX, y: slot.offsetTop + el.offsetTop + l.offsetY, w: el.offsetWidth, h: el.offsetHeight });
}
onMounted(() => {
    document.addEventListener('pointerdown', onDocPointerDown);
    document.addEventListener('keydown', onDocKeyDown);
    document.addEventListener('keyup', onDocKeyUp);
});
onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onDocPointerDown);
    document.removeEventListener('keydown', onDocKeyDown);
    document.removeEventListener('keyup', onDocKeyUp);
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
.estage .ghost { opacity: 0.35; filter: saturate(0.25); pointer-events: none; }
.estage .ghost .panel { pointer-events: none; cursor: default; }
.estage .ghost.ghost-off { visibility: hidden; }
/* the stage shows the designed layout at once: no gliding when another member is opened or a design changes */
.estage .panel.glide { transition: none; }
.estage.ghosts-live .ghost .panel { pointer-events: auto; cursor: pointer; }
.estage.ghosts-live .ghost:hover .panel { outline: calc(3px * var(--inv)) solid var(--amber); outline-offset: calc(2px * var(--inv)); }
.gap-handle { position: absolute; z-index: 7; pointer-events: none; }
.gap-handle.gap-v { width: 0; border-left: calc(2px * var(--inv)) dashed #38d5ff; }
.gap-handle.gap-h { height: 0; border-top: calc(2px * var(--inv)) dashed #38d5ff; }
.gap-pill { position: absolute; pointer-events: auto; cursor: pointer; white-space: nowrap; transform: translate(-50%, -50%); font: 600 calc(12px * var(--inv)) var(--mono); padding: calc(2px * var(--inv)) calc(8px * var(--inv)); border-radius: calc(999px); border: calc(1px * var(--inv)) solid #38d5ff; background: #0b0d11; color: #38d5ff; min-height: 0; }
.gap-v .gap-pill { left: 0; top: 50%; }
.gap-h .gap-pill { left: 50%; top: 0; }
.estage .sel-layer { outline: calc(2px * var(--inv)) dashed var(--amber); outline-offset: calc(3px * var(--inv)); }
</style>
