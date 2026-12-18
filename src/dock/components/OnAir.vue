<template>
    <section class="onair">
        <div class="section-head">
            <span class="mono-label">ON AIR</span>
            <div class="live-info">{{ sum.live }} of {{ sum.total }} live<template v-if="sum.locked"> · {{ sum.locked }} locked</template></div>
        </div>
        <div class="cue-row">
            <button type="button" class="cue" :disabled="sum.next < 0" @click="dock.cueNext()">
                <span class="cue-text">
                    <span class="cue-label">NEXT CUE</span>
                    <span>
                        <template v-if="sum.next >= 0">{{ panels[sum.next].name }}</template>
                        <template v-else-if="!sum.total">No panels</template>
                        <template v-else-if="sum.locked">Nothing to cue</template>
                        <template v-else>All live</template>
                    </span>
                </span>
                <PlayIcon />
            </button>
            <button type="button" class="btn clear" :disabled="!sum.clearable" @click="dock.hideAll()">Clear all</button>
        </div>
    </section>
</template>

<script setup lang="ts">
// The on-air controls: how many panels are live, Next cue (takes the next panel in the rundown live and hides the
// others) and Clear all. Locked panels are skipped by both.
import { computed } from 'vue';
import { useDock } from '../composables/useDock';
import { onAirSummary } from '../model/onAirSummary';
import PlayIcon from './icons/PlayIcon.vue';

const dock = useDock();
const panels = computed(() => dock.state.value.panels);
const sum = computed(() => onAirSummary(panels.value, dock.state.value.cue));
</script>

<style lang="scss">
.onair { padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; border-bottom: 1px solid var(--line); }
.section-head { display: flex; justify-content: space-between; align-items: baseline; }
.live-info { font-size: 12px; color: #c5c9d3; }
.cue-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(84px, 120px); gap: 8px; }
.cue {
    min-height: 52px; border: 0; border-radius: 10px; background: var(--amber); color: var(--on-amber);
    display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 16px; font-weight: 600; font-size: 14px; text-align: left;
}
.cue:hover { background: #ffd486; }
.cue:disabled { background: var(--card-2); border: 1px solid var(--line-2); color: var(--muted); cursor: default; }
.cue:disabled .cue-label { opacity: 1; }
.cue-text { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; min-width: 0; }
.cue-text > span:last-child { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cue-label { font-size: 10.5px; font-weight: 500; opacity: 0.75; }
.cue svg { flex: none; }
.clear { min-height: 52px; border-radius: 10px; background: var(--card-2); border: 1px solid var(--line-2); color: var(--text); font-weight: 500; }
.clear:disabled { opacity: 0.45; cursor: default; }
</style>
