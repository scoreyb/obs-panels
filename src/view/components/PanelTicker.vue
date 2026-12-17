<template>
    <div v-if="content.label" class="ticker-label" :style="labelStyle">
        <BoundText :template="content.label" />
    </div>
    <div class="ticker-scroll">
        <div ref="track" class="ticker-track" :style="{ animationDuration: duration }" @animationiteration="onWrap">
            <div v-for="half in 2" :key="half" class="ticker-group" :aria-hidden="half === 2 ? 'true' : undefined" :style="{ paddingLeft: Math.round(size * 1.5) + 'px' }">
                <template v-for="r in reps" :key="r">
                    <span v-for="item in snapshot" :key="item.id" class="ticker-item" :style="{ ...itemStyle, marginRight: gap + 'px' }">
                        <BoundText :template="item.text" />
                    </span>
                </template>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
// A ticker: an optional label and a track of items that scrolls forever. The track plays a snapshot of the enabled entries.
// Edits (text, on/off, added, removed, moved) and a new speed are adopted only when the loop wraps, so the scroll never jumps
// or restarts while someone types; while the ticker is not showing they apply at once. {placeholders} still update in place.
import { computed, inject, nextTick, ref, shallowRef, watch } from 'vue';
import type { Design } from '../../shared/design/Design';
import { FRAME } from '../../shared/design/FRAME';
import type { PanelContent } from '../../shared/model/PanelContent';
import { renderTemplate } from '../../shared/template/renderTemplate';
import type { TickerEntry } from '../../shared/ticker/TickerEntry';
import { nextTickerSnapshot } from '../../shared/ticker/nextTickerSnapshot';
import { tickerEntriesOf } from '../../shared/ticker/tickerEntriesOf';
import { FrameWidthKey } from '../FrameWidthKey';
import { PanelContextKey } from '../PanelContextKey';
import { subtitleStyle } from '../subtitleStyle';
import { titleStyle } from '../titleStyle';
import BoundText from './BoundText.vue';

const props = defineProps<{ design: Design; content: PanelContent }>();
const ctx = inject(PanelContextKey)!;
const { type: T } = props.design;
const track = ref<HTMLElement | null>(null);

const labelStyle = {
    ...titleStyle(T),
    background: props.design.accent,
    padding: `0 ${Math.round(T.titleSize * 0.7)}px`,
};
const itemStyle = subtitleStyle(T);
const size = T.subtitleSize;
const gap = Math.round(size * 3);

/** the track is on screen and scrolling: only then do edits wait for the wrap */
function onAir(): boolean {
    const el = track.value;
    if (!el || !el.isConnected || el.getClientRects().length === 0 || getComputedStyle(el).visibility === 'hidden') return false;
    return el.getAnimations().length > 0;
}

/** estimate the width of one pass so that each half of the track is wider than the frame: the track is two identical halves and scrolls by exactly one half, so the loop is seamless */
const estimateOf = (entries: { text: string }[]) =>
    entries.map((t) => renderTemplate(t.text, ctx.lookup)).reduce((sum, t) => sum + t.length * size * 0.5 + gap, Math.round(size * 1.5)) || 1;

const latest = computed<TickerEntry[]>(() => tickerEntriesOf(props.content));
const snapshot = shallowRef(nextTickerSnapshot([], latest.value, false, false));
const estimate = ref(estimateOf(snapshot.value));
const speed = ref(props.design.animation.tickerSpeed);

/** take the latest entries and speed onto the track */
async function adopt(atWrap: boolean) {
    const next = nextTickerSnapshot(snapshot.value, latest.value, atWrap, onAir());
    const wanted = props.design.animation.tickerSpeed;
    if (next === snapshot.value && wanted === speed.value) return;
    const before = duration.value;
    snapshot.value = next;
    estimate.value = estimateOf(next);
    speed.value = wanted;
    if (atWrap && duration.value !== before) {
        // a new duration would keep the old position in the loop: start the new loop from its beginning (seamless at the wrap)
        await nextTick();
        track.value?.getAnimations().forEach((a) => (a.currentTime = 0));
    }
}
watch([latest, () => props.design.animation.tickerSpeed], () => adopt(false), { deep: true });
function onWrap(e: AnimationEvent) {
    if (e.target === track.value) adopt(true);
}
watch(snapshot, (s) => ctx.playing(s.map((e) => ({ id: e.id, text: e.text }))), { immediate: true });

// each half must also be wider than the frame the panel sits in, which is wider than 1920 design px on an ultrawide source
const frameWidth = inject(FrameWidthKey, ref(FRAME.width));
const reps = computed(() => Math.max(1, Math.ceil((frameWidth.value + 400) / estimate.value)));
const duration = computed(() => Math.max(2, (estimate.value * reps.value) / speed.value) + 's');
</script>
