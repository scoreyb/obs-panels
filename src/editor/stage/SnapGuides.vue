<template>
    <div class="snap-layer">
        <div v-for="(g, i) in guides" :key="i" class="snap-line" :class="['snap-' + g.kind, 'snap-' + g.axis]" :style="g.axis === 'x' ? { left: g.value + 'px' } : { top: g.value + 'px' }">
            <span>
                <template v-if="g.kind === 'edge'">Edge</template>
                <template v-else-if="g.kind === 'centre'">Centre</template>
                <template v-else-if="g.kind === 'ghost'">Ghost</template>
                <template v-else>Safe area</template>
            </span>
        </div>
    </div>
</template>

<script setup lang="ts">
// The guide lines shown while the panel is dragged and snaps to the screen edges, the centre or the safe area.
import type { SnapResult } from '../snap/SnapResult';

defineProps<{ guides: SnapResult['guides'] }>();
</script>

<style lang="scss">
.snap-layer { position: absolute; inset: 0; pointer-events: none; z-index: 6; }
.snap-line { position: absolute; }
.snap-line.snap-x { top: 0; bottom: 0; width: calc(2px * var(--inv)); margin-left: calc(-1px * var(--inv)); }
.snap-line.snap-y { left: 0; right: 0; height: calc(2px * var(--inv)); margin-top: calc(-1px * var(--inv)); }
.snap-line.snap-edge, .snap-line.snap-centre { background: #ff4fd8; color: #ff4fd8; }
.snap-line.snap-ghost { background: #38d5ff; color: #38d5ff; }
.snap-line.snap-safe { background: var(--amber); color: var(--amber); }
.snap-line span { position: absolute; font: 500 calc(11px * var(--inv)) var(--mono); background: #0b0d11; padding: calc(1px * var(--inv)) calc(5px * var(--inv)); border-radius: calc(3px * var(--inv)); white-space: nowrap; }
.snap-x span { top: calc(6px * var(--inv)); left: calc(6px * var(--inv)); }
.snap-y span { left: calc(6px * var(--inv)); top: calc(4px * var(--inv)); }
</style>
