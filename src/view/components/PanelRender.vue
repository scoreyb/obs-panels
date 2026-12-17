<template>
    <div ref="slot" class="slot" :style="slotStyle">
        <PanelBox :key="signature" :panel="built" />
    </div>
</template>

<script setup lang="ts">
// Renders one panel (content + design) in the 1920x1080 frame and plays its in/out animations.
// Used by the view; the dock thumbnails and the editor stage use it too (`static` for a panel that is simply shown).
// All user text goes in as text nodes; the only markup that is ever imported is custom SVG, and only after sanitizeSvg().
// The panel is rebuilt (its PanelBox remounted) whenever its design, content, shownAt or tool state change.

import { computed, onBeforeUnmount, onMounted, onUpdated, provide, shallowRef, watch } from 'vue';
import { FRAME } from '../../shared/design/FRAME';
import type { Panel } from '../../shared/model/Panel';
import { createToolset } from '../../tools/createToolset';
import type { Toolset } from '../../tools/Toolset';
import { PanelPlayer } from '../animation/PanelPlayer';
import { FLEX } from '../FLEX';
import { anchorParts } from '../anchorParts';
import { useToolTicker } from '../composables/useToolTicker';
import { PanelFitter } from '../fit/PanelFitter';
import type { SliceController } from '../fit/SliceController';
import { sliceRegistry } from '../fit/sliceRegistry';
import type { PanelContext } from '../PanelContext';
import { PanelContextKey } from '../PanelContextKey';
import PanelBox from './PanelBox.vue';

const props = withDefaults(
    defineProps<{
        panel: Panel;
        zIndex?: number;
        /** false: no scrolling animation of text that does not fit (a still preview) */
        scroll?: boolean;
        /** false: tool values (a running clock) are not kept up to date */
        ticking?: boolean;
        /** whether showing and hiding is animated (the very first state is not, so a reload does not replay every entrance) */
        animate?: boolean;
        /** shown at all times, without animation, whatever panel.display says */
        static?: boolean;
    }>(),
    { zIndex: 1, scroll: true, ticking: true, animate: true, static: false },
);
const emit = defineEmits<{ fit: [result: NonNullable<PanelFitter['result']>] }>();

const slot = shallowRef<HTMLElement | null>(null);

// ---- what the panel looks like: rebuilt when this changes ----
const signature = computed(() => JSON.stringify([props.panel.design, props.panel.content, props.panel.shownAt, props.panel.toolState]));
const built = shallowRef(props.panel);
// tools measure time from when the panel was shown; a panel never shown starts counting when first drawn
const firstSeen = Date.now();

function makeToolset(panel: Panel): Toolset {
    const set = createToolset(panel.design, panel, { shownAt: typeof panel.shownAt === 'number' ? panel.shownAt : firstSeen });
    set.start();
    return set;
}
const toolset = shallowRef<Toolset>(makeToolset(props.panel));
const needsTick = computed(() => props.ticking && toolset.value.needsTick);

let fitter: PanelFitter | null = null;
/** the fitter belongs to the slot element, so it exists once the component is mounted */
const getFitter = (): PanelFitter => (fitter ??= new PanelFitter(slot.value!, () => built.value));
let pendingSlice: SliceController | null = null;
let rebuilt = true;

const visible = () => !!slot.value && slot.value.style.display !== 'none' && slot.value.isConnected;
const ticker = useToolTicker(() => needsTick.value && visible());

const context: PanelContext = {
    lookup: (name) => toolset.value.lookup(name),
    tick: ticker.tick,
    needsTick,
    requestFit() {
        const f = getFitter();
        f.needsFit = true;
        f.ensureFit();
    },
    setSlice(ctrl) {
        pendingSlice = ctrl;
    },
};
provide(PanelContextKey, context);

watch(signature, () => {
    toolset.value.stop();
    toolset.value = makeToolset(props.panel);
    built.value = props.panel;
    rebuilt = true;
    if (fitter) fitter.needsFit = true;
}, { flush: 'pre' });

// ---- the slot: the safe area the panel is anchored in ----
const slotStyle = computed(() => {
    const L = props.panel.design.layout;
    const [row, col] = anchorParts(L.anchor);
    const full = L.kind === 'fullframe';
    const sx = full ? 0 : (FRAME.width * L.safeMargin) / 100;
    const sy = full ? 0 : (FRAME.height * L.safeMargin) / 100;
    return { left: sx + 'px', right: sx + 'px', top: sy + 'px', bottom: sy + 'px', justifyContent: FLEX[col], alignItems: FLEX[row], zIndex: String(props.zIndex) };
});

// ---- showing and hiding ----
let player: PanelPlayer | null = null;
let shown = false;

function play(entering: boolean, animate = props.animate) {
    shown = entering;
    player!.play(props.panel, entering, animate);
}

/** what has to happen once a freshly built PanelBox is in the DOM */
function afterBuild() {
    const f = getFitter();
    if (rebuilt) {
        rebuilt = false;
        const p = slot.value!.firstElementChild as HTMLElement | null;
        if (p && pendingSlice) {
            pendingSlice.designH = built.value.design.layout.height;
            sliceRegistry.set(p, pendingSlice);
        }
        pendingSlice = null;
        ticker.refresh();
    }
    f.ensureFit();
}

onMounted(() => {
    const el = slot.value!;
    el.style.display = 'none';
    const f = getFitter();
    f.scroll = props.scroll;
    player = new PanelPlayer(el, f, () => ticker.refresh());
    el.addEventListener('panelfit', ((e: CustomEvent) => emit('fit', e.detail)) as EventListener);
    afterBuild();
    if (props.static || props.panel.display) play(true, props.static ? false : props.animate);
});

onUpdated(afterBuild);

watch(() => props.panel.display, (on) => {
    if (props.static || on === shown) return;
    play(on);
});

watch(() => props.scroll, (v) => {
    getFitter().scroll = v;
});

onBeforeUnmount(() => {
    player?.dispose();
    toolset.value.stop();
    fitter?.dispose();
});

defineExpose({
    /** show or hide with the designed animation */
    play,
    /** measure the text again now */
    fit: () => {
        const f = getFitter();
        f.needsFit = true;
        f.ensureFit();
    },
    /** the fitter (its last result, measure()) */
    fitter: getFitter,
    slot,
});
</script>

<style lang="scss">
@use 'tokens' as *;
@use 'mixins' as *;

// Panel rendering. Everything is laid out in a 1920x1080 frame (see ViewApp). These rules are global on purpose:
// the text fitter adds classes (wrap, single, clamped, scroll-x...) to the panel it measures.

.slot {
    position: absolute;
    display: flex;
    box-sizing: border-box;
    pointer-events: none;
}

.panel {
    position: relative;
    box-sizing: border-box;
    flex: none;
    max-width: 100%;
    display: flex;
    flex-direction: column;
    will-change: transform, opacity;
    -webkit-font-smoothing: antialiased;
}
.panel.svgish { overflow: visible; }

.panel .bg { @include fill-parent; border-radius: inherit; pointer-events: none; }
.panel .bg.clipped { overflow: hidden; }
.panel .bg-svg { @include fill-parent; width: 100%; height: 100%; overflow: visible; display: block; }
.panel .bg-img { @include fill-parent; width: 100%; height: 100%; object-fit: cover; display: block; }
.panel .bg-slice { @include fill-parent; box-sizing: border-box; border-style: solid; border-color: transparent; border-image-repeat: stretch; }
.panel .bg-svg-crop { overflow: hidden; }
.panel .scrim { position: absolute; top: 0; bottom: 0; }

.panel .content {
    min-height: 0;
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
}
.panel.has-logo .content { flex-direction: row; align-items: center; gap: $logo-gap; }
.panel .text { display: flex; flex-direction: column; min-width: 0; }
.panel.scrim .content { max-width: 72%; }
.panel.w-auto .layer { white-space: pre; }

.panel .title { line-height: 1.1; }
.panel .subtitle { line-height: 1.2; margin-top: 0.12em; }
.panel .body { white-space: pre-line; line-height: 1.35; margin-top: 0.3em; }
.panel.w-auto .body { white-space: pre; }
.panel .list { margin: 0.3em 0 0; padding-left: 1.2em; line-height: 1.35; }
.panel .logo { display: block; max-width: 240px; max-height: 120px; }
.panel .picture { display: block; max-width: 100%; height: auto; margin-top: 16px; }

.panel.clip-ribbon .content { display: grid; grid-template-rows: 46fr 24fr; grid-template-columns: minmax(0, 1fr); height: 100%; flex: 1 1 auto; }
.panel.clip-ribbon .layer { align-self: center; margin: 0; }
.panel.clip-ribbon .subtitle { line-height: 1; }

/* ticker */
.panel.kind-ticker { flex-direction: row; align-items: stretch; overflow: hidden; }
.panel .ticker-label { position: relative; z-index: 1; flex: none; display: flex; align-items: center; line-height: 1; white-space: pre; }
.panel .ticker-scroll { position: relative; flex: 1 1 auto; min-width: 0; overflow: hidden; display: flex; align-items: center; }
.panel .ticker-track { display: flex; width: max-content; will-change: transform; }
.panel .ticker-group { display: flex; flex: none; }
.panel .ticker-item { flex: none; white-space: pre; }

/* badge */
.panel.kind-badge .badge-svg { @include fill-parent; width: 100%; height: 100%; overflow: visible; }
.panel .badge-centre { @include fill-parent; display: flex; align-items: center; justify-content: center; text-align: center; line-height: 1.1; }
.panel .badge-centre img { max-width: 44%; max-height: 44%; }

/* continuous decorative animations: only when the design asks for a loop, never with reduced motion */
@keyframes dash { to { stroke-dashoffset: -320; } }
@keyframes spin { to { transform: rotate(360deg); } }
@keyframes tick { to { transform: translateX(-50%); } }
@keyframes glow { 50% { opacity: 0.45; } }
@keyframes drift { 50% { transform: translateY(-6px) rotate(4deg); } }
@keyframes morph { 50% { d: path("M30 20C90 -10 330 0 370 30C410 60 390 130 330 140C250 152 80 150 35 125C-5 100 -20 45 30 20Z"); } }

.panel .a-spin { transform-origin: 50% 50%; }
.panel .a-drift { transform-origin: center; transform-box: fill-box; }
@media (prefers-reduced-motion: no-preference) {
    .panel.loop .a-dash { animation: dash 4s linear infinite; }
    .panel.loop .a-spin { animation: spin 14s linear infinite; }
    .panel.loop .a-glow { animation: glow 2.4s ease-in-out infinite; }
    .panel.loop .a-drift { animation: drift 4s ease-in-out infinite; }
    .panel.loop .blob-path { animation: morph 7s ease-in-out infinite; }
    .panel.loop .ticker-track { animation: tick linear infinite; }
}
.panel.clip-ribbon .text { display: contents; }

/* text fitting (see PanelFitter) */
.panel .layer { overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.panel .ticker-item, .panel .ticker-label, .panel .badge-centre { font-variant-numeric: tabular-nums; }
.panel .layer[hidden] { display: none; }
.panel.wrap .layer { white-space: pre-wrap; overflow-wrap: anywhere; }
.panel.wrap .body { white-space: pre-line; }
.panel.clamped .layer { overflow-wrap: anywhere; }
.panel.single .text { max-width: 100%; }
.panel.single .title, .panel.single .subtitle { white-space: nowrap; max-width: 100%; overflow: hidden; }
.panel .scroll-inner { will-change: transform; }
.panel .scroll-x .scroll-inner { display: inline-block; white-space: nowrap; }
.panel .scroll-y .scroll-inner { display: block; }
@property --fl { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --fr { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --ft { syntax: '<length>'; inherits: false; initial-value: 0px; }
@property --fb { syntax: '<length>'; inherits: false; initial-value: 0px; }
.panel .layer.scroll-x {
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 var(--fl), #000 calc(100% - var(--fr)), transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0, #000 var(--fl), #000 calc(100% - var(--fr)), transparent 100%);
}
.panel .layer.scroll-y {
    -webkit-mask-image: linear-gradient(180deg, transparent 0, #000 var(--ft), #000 calc(100% - var(--fb)), transparent 100%);
    mask-image: linear-gradient(180deg, transparent 0, #000 var(--ft), #000 calc(100% - var(--fb)), transparent 100%);
}
</style>
