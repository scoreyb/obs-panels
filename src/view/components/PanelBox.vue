<template>
    <div :class="[classes, { glide: smooth }]" :style="[style, { width: widthStyle, translate: translateStyle }]">
        <PanelBackground v-if="kind === 'box' || kind === 'fullframe'" :design="design" />
        <PanelTicker v-if="kind === 'ticker'" :design="panel.design" :content="panel.content" />
        <PanelBadge v-else-if="kind === 'badge'" :design="design" :content="panel.content" />
        <PanelContentBox v-else :design="design" :content="panel.content" />
    </div>
</template>

<script setup lang="ts">
// The .panel element: size, position, border, shadow and fill, with the layout's parts inside.
import { computed, inject, ref, type CSSProperties } from 'vue';
import { FrameWidthKey } from '../FrameWidthKey';
import { FRAME } from '../../shared/design/FRAME';
import { effectiveMaxHeight } from '../../shared/design/effectiveMaxHeight';
import { resolveOverflow } from '../../shared/design/resolveOverflow';
import { withAlpha } from '../../shared/design/withAlpha';
import type { Panel } from '../../shared/model/Panel';
import { panelTraits } from '../panelTraits';
import PanelBackground from './PanelBackground.vue';
import PanelBadge from './PanelBadge.vue';
import PanelContentBox from './PanelContentBox.vue';
import PanelTicker from './PanelTicker.vue';

const props = defineProps<{
    panel: Panel;
    /** where the group layout puts an attached panel, as the `translate` from its zero-offset position (absent: its own offset) */
    place?: { x: number; y: number } | null;
    /** moves to a new place glide instead of jumping (not the first placement) */
    smooth?: boolean;
}>();
const design = props.panel.design;
const content = props.panel.content;
const { layout: L, shape: S, background: B, animation: A } = design;
const kind = L.kind;
const { shaped, svgish, full } = panelTraits(design);

const classes = [
    'panel',
    'kind-' + kind,
    { svgish, ['clip-' + S.clip]: shaped, loop: A.loop, 'w-auto': L.width === 'auto', scrim: B.scrim, 'has-logo': !!content.logo && kind !== 'badge' },
];

const px = (v: number) => v + 'px';
const widthPx = L.width === 'auto' ? null : Math.round((FRAME.width * L.width) / 100);
// a share of the frame, which is wider than 1920 on an ultrawide source (a badge keeps its size: it is a circle)
// panels keep their designed size; a ticker spans the real frame width
const frameWidth = inject(FrameWidthKey, ref(FRAME.width));
const widthStyle = computed(() => (full ? '100%' : L.width === 'auto' ? 'fit-content' : px(Math.round(((kind === 'ticker' ? frameWidth.value : FRAME.width) * L.width) / 100))));
const translateStyle = computed(() => (props.place ? `${props.place.x}px ${props.place.y}px` : `${L.offsetX}px ${L.offsetY}px`));
const overflow = resolveOverflow(design);
// a fixed height is a minimum when the box may grow with its text
const grows = kind === 'box' && L.height > 0 && overflow === 'grow';

const style: CSSProperties = {
    height: full ? '100%' : L.height && !grows ? px(L.height) : kind === 'badge' && widthPx ? px(widthPx) : '',
    minHeight: grows ? px(L.height) : '',
    maxHeight: kind === 'box' && overflow === 'grow' && Number.isFinite(effectiveMaxHeight(L)) ? px(effectiveMaxHeight(L)) : '',
    textAlign: L.align,
    borderRadius: S.corners ? S.corners.map(px).join(' ') : px(S.radius),
};

// border (not for shapes: they have their own outline)
if (S.border.width > 0 && S.border.sides !== 'none' && !svgish) {
    const b = `${S.border.width}px solid ${S.border.colour}`;
    if (S.border.sides === 'all') style.border = b;
    else if (S.border.sides === 'left') style.borderLeft = b;
    else if (S.border.sides === 'bottom') style.borderBottom = b;
}
if (S.shadow) {
    if (svgish) style.filter = 'drop-shadow(0 18px 24px rgba(0, 0, 0, 0.35))';
    else style.boxShadow = '0 18px 50px rgba(0, 0, 0, 0.4)';
}

// fill
if (!svgish) {
    switch (B.type) {
        case 'gradient':
            style.background = `linear-gradient(${B.angle}deg, ${withAlpha(B.colour, B.opacity)}, ${withAlpha(B.colour2, B.opacity)})`;
            break;
        case 'glass':
            style.background = withAlpha(B.colour, B.opacity);
            style.backdropFilter = 'blur(40px) saturate(1.4)';
            break;
        default: // solid, image, gif
            style.background = withAlpha(B.colour, B.opacity);
    }
}
</script>
