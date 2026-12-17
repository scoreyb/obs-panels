<template>
    <section class="rundown-head">
        <span class="mono-label">RUNDOWN</span>
        <div class="segmented" role="group" aria-label="Filter">
            <button type="button" class="seg" :aria-pressed="dock.filter.value === 'all'" @click="dock.filter.value = 'all'">All</button>
            <button type="button" class="seg" :aria-pressed="dock.filter.value === 'live'" @click="dock.filter.value = 'live'">Live</button>
        </div>
    </section>
</template>

<script setup lang="ts">
// The rundown heading with the All / Live filter.
import { useDock } from '../composables/useDock';

const dock = useDock();
</script>

<style lang="scss">
.rundown-head { padding: 12px 16px 6px; display: flex; justify-content: space-between; align-items: center; }
.segmented { display: flex; gap: 4px; background: #181b21; border: 1px solid #262a33; border-radius: 8px; padding: 3px; }
.seg { min-height: 30px; border: 0; background: transparent; color: var(--muted); border-radius: 6px; padding: 4px 12px; font-size: 11.5px; }
.seg[aria-pressed='true'] { background: #2a2f3a; color: var(--text); }
</style>
