<template>
    <svg v-if="first" ref="root" class="bg-svg" preserveAspectRatio="none" viewBox="0 0 1 1" aria-hidden="true">
        <svg v-for="cell in cells" :key="cell.key" :ref="(el) => setCell(cell.key, el)" preserveAspectRatio="none">
            <SvgNodes :nodes="cell.nodes" />
        </svg>
    </svg>
</template>

<script setup lang="ts">
// 9-slice an SVG: up to nine nested <svg> cells, each showing its region of the source through its own viewBox.
// The copies are real elements (not an <img>), so SMIL and the helper classes keep working; ids are re-prefixed per copy.
// Cell positions are set by the fitter (through `apply`) once the box size is known.
import { inject, onMounted, ref } from 'vue';
import type { SliceController } from '../fit/SliceController';
import { PanelContextKey } from '../PanelContextKey';
import { nextUid } from '../nextUid';
import { prefixSvgIds } from '../../shared/slice/prefixSvgIds';
import type { SlicePct } from '../../shared/slice/SlicePct';
import { sliceCells } from '../../shared/slice/sliceCells';
import { svgViewBox } from '../../shared/slice/svgViewBox';
import { sanitizeSvg } from '../svg/sanitizeSvg';
import type { SvgNode } from '../svg/SvgNode';
import SvgNodes from './SvgNodes.vue';

const props = defineProps<{ markup: string; pct: SlicePct }>();
const ctx = inject(PanelContextKey)!;
const root = ref<SVGSVGElement | null>(null);

const first = sanitizeSvg(props.markup);
const vb = svgViewBox(first ? first.markup : '');
const uid = nextUid();
const pct = props.pct;
const cols = [pct.left > 0, true, pct.right > 0];
const rows = [pct.top > 0, true, pct.bottom > 0];

interface Cell {
    key: string;
    col: number;
    row: number;
    nodes: (SvgNode | string)[];
}
const cells: Cell[] = [];
if (first) {
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
            if (!cols[col] || !rows[row]) continue;
            const copy = sanitizeSvg(prefixSvgIds(first.markup, `sl${uid}-${row}${col}-`));
            if (copy) cells.push({ key: `${col}${row}`, col, row, nodes: copy.root.children });
        }
    }
}

const els = new Map<string, SVGElement>();
function setCell(key: string, el: unknown) {
    if (el) els.set(key, el as SVGElement);
    else els.delete(key);
}

const ctrl: SliceController = {
    nat: { w: vb.w, h: vb.h },
    pct,
    bg: null,
    designH: 0,
    apply(caps, W, H) {
        root.value?.setAttribute('viewBox', `0 0 ${W} ${H}`);
        for (const c of sliceCells(W, H, caps, vb, pct, 0.6)) {
            const e = els.get(`${c.col}${c.row}`);
            if (!e) continue;
            e.setAttribute('x', String(c.x));
            e.setAttribute('y', String(c.y));
            e.setAttribute('width', String(c.width));
            e.setAttribute('height', String(c.height));
            e.setAttribute('viewBox', c.viewBox.join(' '));
        }
    },
};

onMounted(() => {
    if (!root.value) return;
    ctrl.bg = root.value.parentElement;
    ctx.setSlice(ctrl);
});
</script>
