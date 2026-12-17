<template>
    <div class="slice-guides">
        <div
            v-for="line in lines" :key="line.edge" class="slice-line" :class="line.vertical ? 'sl-v' : 'sl-h'" :title="'Drag to change the ' + line.edge + ' slice'"
            :style="line.vertical ? { left: line.pos + 'px' } : { top: line.pos + 'px' }" @pointerdown.stop.prevent="startDrag($event, line)"
        >
            <span>{{ Math.round(slice[line.edge] * 10) / 10 }}%</span>
        </div>
    </div>
</template>

<script setup lang="ts">
// The cap lines of a sliced background, drawn over the panel and draggable: they set how much of each edge of the artwork is kept
// as it is. Shown while the Style tab is open; the stage teleports it into the panel element, so it moves with the panel.
import { computed } from 'vue';
import type { DesignSlice } from '../../shared/design/DesignSlice';
import { pctFromCap } from '../../shared/slice/pctFromCap';
import { useEditor } from '../composables/useEditor';
import type { SliceInfo } from './SliceInfo';

type Edge = 'left' | 'right' | 'top' | 'bottom';
interface Line {
    edge: Edge;
    vertical: boolean;
    /** distance from the panel's left or top edge */
    pos: number;
}

const props = defineProps<{ info: SliceInfo; slice: DesignSlice; scale: number }>();
const editor = useEditor();

const lines = computed<Line[]>(() => {
    const c = props.info.caps;
    return [
        { edge: 'left', vertical: true, pos: c.l },
        { edge: 'right', vertical: true, pos: c.W - c.r },
        { edge: 'top', vertical: false, pos: c.t },
        { edge: 'bottom', vertical: false, pos: c.H - c.b },
    ];
});

function startDrag(e: PointerEvent, line: Line) {
    const { caps, nat } = props.info;
    const start = { x: e.clientX, y: e.clientY };
    const move = (ev: PointerEvent) => {
        const raw = line.pos + (line.vertical ? ev.clientX - start.x : ev.clientY - start.y) / props.scale;
        const px = line.edge === 'left' ? raw : line.edge === 'right' ? caps.W - raw : line.edge === 'top' ? raw : caps.H - raw;
        const pct = Math.round(pctFromCap(line.edge, Math.max(0, px), caps.W, caps.Hs || caps.H, nat) * 10) / 10;
        editor.mutate((d) => { d.background.slice[line.edge] = pct; });
    };
    const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
}
</script>

<style lang="scss">
.slice-guides { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
.slice-line { position: absolute; pointer-events: auto; background: #38bdf8; opacity: 0.9; }
.slice-line.sl-v { top: 0; bottom: 0; width: calc(2px * var(--inv)); margin-left: calc(-1px * var(--inv)); cursor: ew-resize; }
.slice-line.sl-h { left: 0; right: 0; height: calc(2px * var(--inv)); margin-top: calc(-1px * var(--inv)); cursor: ns-resize; }
.slice-line::before { content: ''; position: absolute; inset: calc(-8px * var(--inv)); }
.slice-line span { position: absolute; left: calc(4px * var(--inv)); top: calc(4px * var(--inv)); font: 600 calc(11px * var(--inv)) var(--mono); color: #38bdf8; background: rgba(8, 12, 18, 0.8); padding: 0 calc(3px * var(--inv)); }
</style>
