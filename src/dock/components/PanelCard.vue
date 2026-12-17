<template>
    <div class="card" :class="{ selected, live: panel.display }" :data-id="panel.id">
        <div class="card-row">
            <span class="num">{{ String(index + 1).padStart(2, '0') }}</span>
            <div class="thumb-wrap">
                <PanelThumb :panel="panel" @fit="fit = $event" />
                <span class="fit-warn" role="img" aria-label="Text doesn't fit this design" title="Text doesn't fit this design" :hidden="!cutOff"><AlertIcon /></span>
            </div>
            <button type="button" class="card-main" :aria-expanded="selected" @click="dock.toggleSelected(panel.id)">
                <span class="name">{{ panel.name }}</span>
                <span class="meta">
                    <template v-for="(part, i) in metaParts(panel)" :key="i">
                        <span v-if="i" aria-hidden="true">·</span>
                        <span>{{ part }}</span>
                    </template>
                </span>
                <span class="readout" role="timer" :hidden="!readout"><template v-if="readout?.done">Done</template><template v-else>{{ readout?.left }} left</template></span>
            </button>
            <button type="button" class="tally" :aria-pressed="panel.display" :aria-label="`On air: ${panel.name}`" @click="dock.toggleLive(panel.id)">
                <template v-if="panel.display">LIVE</template><template v-else>OFF</template>
            </button>
        </div>
        <div v-if="selected" class="card-body-host">
            <CardBody :panel="panel" :index="index" :total="total" :cut-off="cutOff" />
        </div>
    </div>
</template>

<script setup lang="ts">
// One rundown card: number, thumbnail (with the text-does-not-fit badge), name, meta line, countdown readout and the
// LIVE / OFF tally; expanding it shows the card body.
import { computed, ref } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import type { FitResult } from '../../view/fit/FitResult';
import { useDock } from '../composables/useDock';
import { countdownReadout } from '../model/countdownReadout';
import { metaParts } from '../model/metaParts';
import PanelThumb from '../../ui/thumb/PanelThumb.vue';
import CardBody from './CardBody.vue';
import AlertIcon from './icons/AlertIcon.vue';

const props = defineProps<{ panel: Panel; index: number; total: number; selected: boolean }>();
const dock = useDock();

const fit = ref<FitResult | null>(null);
// shrunk or scrolling text still reads fine: only cut-off text is a problem
const cutOff = computed(() => !!fit.value && fit.value.overflow && fit.value.cut);
const readout = computed(() => countdownReadout(props.panel, dock.now.value));
</script>

<style lang="scss">
.card { border-radius: 10px; background: var(--card); border: 1px solid var(--line); overflow: hidden; }
.card.selected { background: var(--card-2); border-color: #3a3f4b; }
.card.live { border-color: #7a2b2b; }
.card-row { display: flex; align-items: center; gap: 12px; padding: 10px 10px 10px 12px; }
.num { font-family: var(--mono); font-size: 11px; color: #7d8494; width: 16px; flex: none; }
.thumb-wrap { position: relative; flex: none; }
.fit-warn { position: absolute; top: -5px; right: -5px; z-index: 1; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 50%; background: #dc2626; color: #fff; border: 1px solid #0b0d11; }
.fit-warn svg { width: 12px; height: 12px; }
.card-main { flex: 1; min-width: 0; min-height: 44px; text-align: left; background: transparent; border: 0; padding: 0; display: flex; flex-direction: column; justify-content: center; gap: 3px; }
.name { font-weight: 600; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.meta { display: flex; gap: 6px; font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; }
.meta > span:first-child, .meta > span:nth-child(3), .meta > span:nth-child(5) { overflow: hidden; text-overflow: ellipsis; }
.readout { display: block; margin-top: 2px; font-family: var(--mono); font-size: 11px; color: var(--amber); font-variant-numeric: tabular-nums; }
.tally {
    flex: none; min-width: 70px; height: 44px; border-radius: 8px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.08em; font-weight: 500;
    background: var(--input); border: 1px solid var(--line-2); color: var(--muted);
}
.tally[aria-pressed='true'] { background: var(--live); border-color: var(--live-line); color: #fff; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(255, 77, 77, 0.6); } 70% { box-shadow: 0 0 0 8px rgba(255, 77, 77, 0); } 100% { box-shadow: 0 0 0 0 rgba(255, 77, 77, 0); } }
@media (prefers-reduced-motion: no-preference) {
    .tally[aria-pressed='true'] { animation: pulse 1.6s ease-out infinite; }
}

@media (max-width: 360px) {
    .card-row { gap: 8px; padding-left: 8px; }
    .num { display: none; }
    .tally { min-width: 58px; }
}
</style>
