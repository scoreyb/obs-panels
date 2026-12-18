<template>
    <div ref="slot" class="slot" :class="{ pending: place === null }" :style="slotStyle" :data-panel="panel.id">
        <PanelBox :key="key" :panel="built" :place="place" :smooth="smooth" />
    </div>
</template>

<script setup lang="ts">
// Renders one panel (content + design) in the 1920x1080 frame. It never decides when to show or hide itself: in the view the
// director calls enter/exit/reverse/finish/show/hide (see PanelHandle); `static` panels (dock thumbnails, the editor stage) are simply shown.
// All user text goes in as text nodes; the only markup that is ever imported is custom SVG, and only after sanitizeSvg().
// The panel is rebuilt (its PanelBox remounted) whenever its design, content, shownAt or tool state change, or when another of
// the design's states starts to hold (then the old box cross-fades into the new one).

import { computed, ref, onBeforeUnmount, onMounted, onUpdated, provide, shallowRef, watch } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import { applyState } from '../../shared/states/applyState';
import { matchState } from '../../shared/states/matchState';
import { createToolset } from '../../tools/createToolset';
import type { Toolset } from '../../tools/Toolset';
import { PanelPlayer } from '../animation/PanelPlayer';
import type { PanelHandle } from '../director/PanelHandle';
import { FLEX } from '../FLEX';
import { anchorParts } from '../anchorParts';
import { useToolTicker } from '../composables/useToolTicker';
import { PanelFitter } from '../fit/PanelFitter';
import { prefersReducedMotion } from '../prefersReducedMotion';
import type { SliceController } from '../fit/SliceController';
import { sliceRegistry } from '../fit/sliceRegistry';
import type { PanelContext } from '../PanelContext';
import { PanelContextKey } from '../PanelContextKey';
import { panelStructure } from '../panelStructure';
import PanelBox from './PanelBox.vue';

const props = withDefaults(
    defineProps<{
        panel: Panel;
        zIndex?: number;
        /** false: no scrolling animation of text that does not fit (a still preview) */
        scroll?: boolean;
        /** false: tool values (a running clock) are not kept up to date */
        ticking?: boolean;
        /** shown at all times, without animation, whatever panel.display says */
        static?: boolean;
        /** show this state (an index into design.states) instead of the one that holds now; -1 is the panel's own text */
        forceState?: number | null;
        /** where an attached panel goes (see PanelBox); null while the group layout has not placed it yet (it stays invisible); absent when not attached */
        place?: { x: number; y: number } | null;
        /** hiding keeps the panel laid out (invisible) instead of removing it, so panels attached to it can be positioned */
        keepLayout?: boolean;
    }>(),
    { zIndex: 1, scroll: true, ticking: true, static: false, forceState: null, place: undefined, keepLayout: false },
);
const emit = defineEmits<{ fit: [result: NonNullable<PanelFitter['result']>]; built: []; ticker: [entries: { id: string; text: string }[]]; hidden: [hidden: boolean] }>();

/** how long one state fades into the next */
const STATE_FADE_MS = 250;

const slot = shallowRef<HTMLElement | null>(null);

// ---- what the panel looks like: rebuilt when this changes ----
const baseSignature = computed(() => JSON.stringify([props.panel.design, props.panel.content, props.panel.shownAt, props.panel.toolState]));
// tools measure time from when the panel was shown; a panel never shown starts counting when first drawn
const firstSeen = Date.now();

let running: Toolset | null = null;
/** the tools run again from scratch whenever the design, content, shownAt or tool state change */
const toolset = computed<Toolset>(() => {
    void baseSignature.value;
    running?.stop();
    const panel = props.panel;
    running = createToolset(panel.design, panel, { shownAt: typeof panel.shownAt === 'number' ? panel.shownAt : firstSeen });
    running.start();
    return running;
});
const needsTick = computed(() => props.ticking && toolset.value.needsTick);

let fitter: PanelFitter | null = null;
let fadeIn = false;
/** the fitter belongs to the slot element, so it exists once the component is mounted */
const getFitter = (): PanelFitter => (fitter ??= new PanelFitter(slot.value!, () => built.value));
let pendingSlice: SliceController | null = null;
let rebuilt = true;

const visible = () => !!slot.value && slot.value.style.display !== 'none' && slot.value.style.visibility !== 'hidden' && slot.value.isConnected;
// a panel a state has taken off the view keeps ticking while it is on air, so it comes back when the state stops holding
const ticker = useToolTicker(() => needsTick.value && !!slot.value && slot.value.isConnected && (visible() || props.panel.display));

// ---- states: the first state of the design that holds decides which of the panel's fields are replaced ----
const states = () => props.panel.design.states;
/** the state that holds (-1 for none), judged again with every tick of the clock */
const matched = computed(() => {
    void ticker.tick.value;
    if (props.forceState !== null) return props.forceState >= 0 && props.forceState < states().length ? props.forceState : -1;
    return states().length ? matchState(states(), toolset.value.raw) : -1;
});
/** a state that hides the panel in the view (never in a static render, which is always shown) */
const hidden = computed(() => !props.static && !!states()[matched.value]?.hide);
let lastShown = -1;
/** the state whose text is drawn: while the panel is hidden by a state it keeps the text it had, so its exit does not change under it */
const drawn = computed(() => (hidden.value ? lastShown : (lastShown = matched.value)));
const effective = (): Panel => {
    const state = states()[drawn.value];
    return state ? { ...props.panel, content: applyState(props.panel.content, state) } : props.panel;
};
const signature = computed(() => baseSignature.value + '|' + drawn.value);
const built = shallowRef(effective());
/** the boxes are remounted only when this changes; other changes are patched into them */
const boxKey = (panel: Panel, state: number) => panelStructure(panel) + '|' + state;
const key = computed(() => boxKey(built.value, drawn.value));
let lastKey = key.value;
let lastBase = baseSignature.value;

/** the panel is on screen (entering, on or leaving): a ticker only runs then, and starts again from the right edge when it goes on air */
const onAir = ref(false);

const context: PanelContext = {
    lookup: (name) => toolset.value.lookup(name),
    tick: ticker.tick,
    needsTick,
    onAir,
    scrolls: props.scroll,
    prefilled: props.static,
    playing: (entries) => emit('ticker', entries),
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
    const onlyState = baseSignature.value === lastBase;
    lastBase = baseSignature.value;
    const next = effective();
    // text, settings and tool values that changed leave the boxes alone: their bound text updates in place
    if (boxKey(next, drawn.value) === lastKey) {
        built.value = next;
        return;
    }
    lastKey = boxKey(next, drawn.value);
    if (onlyState && !props.static) crossfade();
    built.value = next;
    rebuilt = true;
    if (fitter) fitter.needsFit = true;
}, { flush: 'pre' });

/** the old box stays on top as a copy that fades out while the new one fades in (see afterBuild) */
function crossfade() {
    const el = slot.value;
    const old = el?.firstElementChild as HTMLElement | null;
    if (!el || !old || !visible() || prefersReducedMotion()) return;
    const copy = old.cloneNode(true) as HTMLElement;
    copy.setAttribute('aria-hidden', 'true');
    Object.assign(copy.style, { position: 'absolute', left: old.offsetLeft + 'px', top: old.offsetTop + 'px', width: old.offsetWidth + 'px', height: old.offsetHeight + 'px', margin: '0' });
    el.appendChild(copy);
    const gone = () => copy.remove();
    copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: STATE_FADE_MS, easing: 'ease', fill: 'forwards' }).onfinish = gone;
    setTimeout(gone, STATE_FADE_MS + 150);
    fadeIn = true;
}

// ---- moves of an attached panel glide, but its first placement does not ----
const smooth = ref(false);
watch(() => props.place, (p) => {
    if (p && !smooth.value) setTimeout(() => (smooth.value = true), 60);
}, { immediate: true });

// ---- the slot: the safe area the panel is anchored in ----
const slotStyle = computed(() => {
    const L = props.panel.design.layout;
    const [row, col] = anchorParts(L.anchor);
    const full = L.kind === 'fullframe';
    // a share of the frame, which fills the whole browser source
    const sx = full ? '0px' : L.safeMargin + '%';
    const sy = full ? '0px' : L.safeMargin + '%';
    return { left: sx, right: sx, top: sy, bottom: sy, justifyContent: FLEX[col], alignItems: FLEX[row], zIndex: String(props.zIndex) };
});

// ---- showing and hiding: only when told to ----
let player: PanelPlayer | null = null;
const ANIMATION_GRACE_MS = 150;
let timeout: ReturnType<typeof setTimeout> | undefined;

/** play an entrance or an exit by hand (the editor's preview buttons, the demo); a stuck animation is finished after its time */
function play(entering: boolean, animate = true): Promise<void> {
    clearTimeout(timeout);
    const done = entering ? player!.enter(props.panel, animate) : player!.exit(props.panel, animate);
    if (player!.running) timeout = setTimeout(() => player!.finish(), props.panel.design.animation.duration + ANIMATION_GRACE_MS);
    return done;
}

/** what has to happen once a freshly built PanelBox is in the DOM */
function afterBuild() {
    const f = getFitter();
    emit('built');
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
    if (fadeIn) {
        fadeIn = false;
        (slot.value!.firstElementChild as HTMLElement | null)?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: STATE_FADE_MS, easing: 'ease' });
    }
    f.ensureFit();
}

onMounted(() => {
    const el = slot.value!;
    if (props.keepLayout) el.style.visibility = 'hidden';
    else el.style.display = 'none';
    const f = getFitter();
    f.scroll = props.scroll;
    player = new PanelPlayer(el, f, () => { onAir.value = true; ticker.refresh(); }, () => { onAir.value = false; }, () => props.keepLayout);
    el.addEventListener('panelfit', ((e: CustomEvent) => emit('fit', e.detail)) as EventListener);
    afterBuild();
    if (props.static) player.show();
    emit('hidden', hidden.value);
});

onUpdated(afterBuild);

/** a state that hides the panel starts or stops holding: the director decides what that means on screen */
watch(hidden, (h) => emit('hidden', h));

watch(() => props.scroll, (v) => {
    getFitter().scroll = v;
});

onBeforeUnmount(() => {
    clearTimeout(timeout);
    player?.dispose();
    running?.stop();
    fitter?.dispose();
});

defineExpose({
    /** what the director asks of a panel */
    handle: (): PanelHandle => ({
        duration: () => props.panel.design.animation.duration,
        enter: () => player!.enter(props.panel),
        exit: () => player!.exit(props.panel),
        reverse: () => player!.reverse(),
        finish: () => player!.finish(),
        show: () => player!.show(),
        hide: () => player!.hide(),
    }),
    /** show or hide with the designed animation, on request (the editor's preview) */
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

.slot.pending { visibility: hidden !important; }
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
.panel.glide { transition: translate 300ms cubic-bezier(0.3, 0, 0.2, 1); }
@media (prefers-reduced-motion: reduce) { .panel.glide { transition: none; } }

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
.panel .ticker-track { position: relative; display: flex; width: 100%; will-change: transform; }
.panel .ticker-item { position: absolute; top: 0; white-space: pre; }
.panel .ticker-strut { position: static; visibility: hidden; width: 0; overflow: hidden; }
.panel .ticker-ghost { visibility: hidden; left: 0; pointer-events: none; }

/* badge */
.panel.kind-badge .badge-svg { @include fill-parent; width: 100%; height: 100%; overflow: visible; }
.panel .badge-centre { @include fill-parent; display: flex; align-items: center; justify-content: center; text-align: center; line-height: 1.1; }
.panel .badge-centre img { max-width: 44%; max-height: 44%; }

/* continuous decorative animations: only when the design asks for a loop, never with reduced motion */
@keyframes dash { to { stroke-dashoffset: -320; } }
@keyframes spin { to { transform: rotate(360deg); } }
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
