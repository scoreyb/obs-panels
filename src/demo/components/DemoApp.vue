<template>
    <div class="page">
        <h1>OBS Panels presets</h1>
        <p class="lead">
            All presets rendered by the view renderer.
            <a v-if="wanted" href="demo.html">Show all</a>
            <template v-else>Add ?preset=&lt;id&gt; to show one full size ({{ PRESETS.map((p) => p.id).join(', ') }}).</template>
        </p>
        <button type="button" class="replay-all" @click="cells.forEach((c) => c?.replay())">Replay all</button>
        <div class="grid" :class="{ single: wanted && matching.length }">
            <DemoCell v-for="(preset, i) in shown" :key="preset.id" :ref="(c) => (cells[i] = c as CellHandle | null)" :preset="preset" />
        </div>
    </div>
</template>

<script setup lang="ts">
// Design review page: every preset in its own 1920x1080 stage, rendered by the same code as the view.
// ?preset=<id> shows a single preset at full width.
import { onMounted } from 'vue';
import { PRESETS } from '../../shared/presets/PRESETS';
import DemoCell from './DemoCell.vue';

type CellHandle = { replay(): void };

const wanted = new URLSearchParams(location.search).get('preset');
const matching = wanted ? PRESETS.filter((p) => p.id === wanted) : PRESETS;
const shown = matching.length ? matching : PRESETS;
const cells: (CellHandle | null)[] = [];

onMounted(() => requestAnimationFrame(() => cells.forEach((c) => c?.replay())));
</script>

<style lang="scss">
html, body { margin: 0; background: #0b0d11; color: #e8eaef; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
.page { box-sizing: border-box; max-width: 1600px; margin: 0 auto; padding: 40px 32px 64px; }
h1 { margin: 0 0 6px; font-size: 32px; font-weight: 600; }
.lead { margin: 0 0 28px; color: #a8aebb; font-size: 14px; }
.lead a { color: #f5b947; }
.replay-all { margin-bottom: 20px; }
.grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px 24px; }
.grid.single { grid-template-columns: minmax(0, 1fr); }
button { background: #1a1d24; border: 1px solid #343944; color: #e8eaef; border-radius: 8px; padding: 6px 12px; font: inherit; font-size: 12px; cursor: pointer; }
button:hover { border-color: #f5b947; }
</style>
