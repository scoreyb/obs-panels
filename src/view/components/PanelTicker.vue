<template>
    <div v-if="content.label" class="ticker-label" :style="labelStyle">
        <BoundText :template="content.label" />
    </div>
    <div ref="scroll" class="ticker-scroll">
        <div ref="track" class="ticker-track">
            <span class="ticker-item ticker-strut" :style="itemStyle" aria-hidden="true">&#8203;</span>
            <span ref="ghost" class="ticker-item ticker-ghost" :style="itemStyle" aria-hidden="true"></span>
            <span
                v-for="seg in segments" :key="seg.key" :ref="watchSize" class="ticker-item" :data-key="seg.key" :data-entry="seg.id"
                :style="{ ...itemStyle, left: seg.start + 'px' }"
            >
                <BoundText :template="seg.text" />
            </span>
        </div>
    </div>
</template>

<script setup lang="ts">
// A ticker: an optional label and a conveyor of segments, one rendered entry each, that scroll in from the right edge at the
// design's speed (see TickerStream). The entries are read only when the next segment is appended (see TickerCursor), so an edit,
// a switch or a new order shows up in the next segments and never changes text that is on screen. {placeholders} update in place.
// With no scrolling (loop off, reduced motion, a still render) the track is simply filled once, from the left.
import { inject, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import type { Design } from '../../shared/design/Design';
import type { PanelContent } from '../../shared/model/PanelContent';
import { renderTemplate } from '../../shared/template/renderTemplate';
import { tickerEntriesOf } from '../../shared/ticker/tickerEntriesOf';
import { PanelContextKey } from '../PanelContextKey';
import { prefersReducedMotion } from '../prefersReducedMotion';
import { subtitleStyle } from '../subtitleStyle';
import { TickerCursor } from '../ticker/TickerCursor';
import type { TickerSegment } from '../ticker/TickerSegment';
import { TickerStream } from '../ticker/TickerStream';
import { titleStyle } from '../titleStyle';
import BoundText from './BoundText.vue';

const props = defineProps<{ design: Design; content: PanelContent }>();
const ctx = inject(PanelContextKey)!;
const { type: T } = props.design;
const scroll = ref<HTMLElement | null>(null);
const track = ref<HTMLElement | null>(null);
const ghost = ref<HTMLElement | null>(null);
const segments = shallowRef<TickerSegment[]>([]);

const labelStyle = {
    ...titleStyle(T),
    background: props.design.accent,
    padding: `0 ${Math.round(T.titleSize * 0.7)}px`,
};
const itemStyle = subtitleStyle(T);
const size = T.subtitleSize;
const gap = Math.round(size * 3);
const lead = Math.round(size * 1.5);
/** the next entry is appended when the tail is closer than this many seconds of travel to the right edge: far enough that a slow frame leaves no gap, near enough that an edit shows up soon */
const READY_SECONDS = 1.5;
const MIN_READY_PX = 100;
const readyPx = () => Math.max(MIN_READY_PX, speed * READY_SECONDS);

/** scrolls at the design's speed; otherwise it is filled once and stays */
const moving = () => ctx.scrolls && props.design.animation.loop && !prefersReducedMotion();

let stream: TickerStream | null = null;
let cursor = new TickerCursor();
let raf = 0;
let shownKey = '';
let listKey = '';
let speed = props.design.animation.tickerSpeed;

/** the width a segment will have: its text rendered now in a hidden twin, plus the gap after it */
function measure(text: string): number {
    const el = ghost.value!;
    el.textContent = renderTemplate(text, ctx.lookup);
    return el.offsetWidth + gap;
}

/** the entries that are on screen, told to the dock when they change */
function report(entries: { id: string; text: string }[]) {
    const key = JSON.stringify(entries);
    if (key === shownKey) return;
    shownKey = key;
    ctx.playing(entries);
}

function frame(now: number) {
    if (!raf) return;
    const w = scroll.value?.clientWidth ?? 0;
    if (!w || !track.value || !ghost.value) {
        raf = requestAnimationFrame(frame);
        return;
    }
    const full = !moving() || ctx.prefilled;
    stream ??= new TickerStream({ speed, area: w, ahead: readyPx(), gap, full, lead });
    const s = stream;
    s.area = w;
    s.ahead = readyPx();
    if (speed !== s.speed) s.setSpeed(now, speed);
    else s.advance(now);
    let guard = 0;
    while (s.needsAppend() && guard++ < 500) {
        const entry = cursor.next(tickerEntriesOf(props.content));
        if (!entry) break;
        s.append(entry.id, entry.text, measure(entry.text));
    }
    track.value.style.transform = `translateX(${-s.travel}px)`;
    const key = s.segments.map((x) => x.key + ':' + x.start).join();
    if (key !== listKey) {
        listKey = key;
        segments.value = s.segments.slice();
    }
    report(s.visible().map((x) => ({ id: x.id, text: x.text })));
    if (moving()) raf = requestAnimationFrame(frame);
    else raf = 0;
}

function begin() {
    end();
    stream = null;
    cursor = new TickerCursor();
    listKey = '';
    segments.value = [];
    raf = requestAnimationFrame(frame);
}

function end() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
}

function stop() {
    end();
    stream = null;
    segments.value = [];
    listKey = '';
    report([]);
}

// runs while the panel is on screen, and starts again from the right edge each time it goes on air
watch(ctx.onAir, (on) => (on ? begin() : stop()), { immediate: true, flush: 'post' });
watch(() => props.design.animation.tickerSpeed, (v) => (speed = v));
// a track that does not scroll is filled again when its entries change (nothing is on screen to protect)
watch(() => JSON.stringify(tickerEntriesOf(props.content)), () => {
    if (!moving() && ctx.onAir.value) begin();
});
onBeforeUnmount(end);

// a segment whose placeholders change its width (a date turning from "May" to "June") moves the ones after it along
let observer: ResizeObserver | null = null;
const watched = new WeakSet<Element>();
function watchSize(el: unknown) {
    if (!(el instanceof HTMLElement) || watched.has(el) || typeof ResizeObserver === 'undefined') return;
    observer ??= new ResizeObserver((list) => {
        let moved = false;
        for (const e of list) {
            const target = e.target as HTMLElement;
            const width = target.offsetWidth;
            if (!width || !stream) continue; // hidden: nothing to measure
            if (stream.resize(Number(target.dataset.key), width + gap)) moved = true;
        }
        if (moved && stream) {
            listKey = '';
            segments.value = stream.segments.slice();
        }
    });
    watched.add(el);
    observer.observe(el);
}
onBeforeUnmount(() => observer?.disconnect());
</script>
