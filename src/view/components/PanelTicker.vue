<template>
    <div v-if="content.label" class="ticker-label" :style="labelStyle">
        <BoundText :template="content.label" />
    </div>
    <div class="ticker-scroll">
        <div class="ticker-track" :style="{ animationDuration: duration }">
            <div v-for="half in 2" :key="half" class="ticker-group" :aria-hidden="half === 2 ? 'true' : undefined" :style="{ paddingLeft: Math.round(size * 1.5) + 'px' }">
                <template v-for="r in reps" :key="r">
                    <span v-for="(item, i) in items" :key="i" class="ticker-item" :style="{ ...itemStyle, marginRight: gap + 'px' }">
                        <BoundText :template="item" />
                    </span>
                </template>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
// A ticker: an optional label and a track of items that scrolls forever.
import { inject } from 'vue';
import type { Design } from '../../shared/design/Design';
import { FRAME } from '../../shared/design/FRAME';
import type { PanelContent } from '../../shared/model/PanelContent';
import { renderTemplate } from '../../shared/template/renderTemplate';
import { PanelContextKey } from '../PanelContextKey';
import { subtitleStyle } from '../subtitleStyle';
import { titleStyle } from '../titleStyle';
import BoundText from './BoundText.vue';

const props = defineProps<{ design: Design; content: PanelContent }>();
const ctx = inject(PanelContextKey)!;
const { type: T, animation: A } = props.design;

const labelStyle = {
    ...titleStyle(T),
    background: props.design.accent,
    padding: `0 ${Math.round(T.titleSize * 0.7)}px`,
};
const itemStyle = subtitleStyle(T);
const items = props.content.tickerItems.filter((t) => t.trim() !== '');
const size = T.subtitleSize;
const gap = Math.round(size * 3);
// estimate the width of one pass so that each half of the track is wider than the frame:
// the track is two identical halves and scrolls by exactly one half, so the loop is seamless
const shown = items.map((t) => renderTemplate(t, ctx.lookup));
const estimate = shown.reduce((sum, t) => sum + t.length * size * 0.5 + gap, Math.round(size * 1.5)) || 1;
const reps = Math.max(1, Math.ceil((FRAME.width + 400) / estimate));
const duration = Math.max(2, (estimate * reps) / A.tickerSpeed) + 's';
</script>
