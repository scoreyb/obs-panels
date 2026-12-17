<template>
    <div class="bg" :class="{ clipped: raster }">
        <template v-if="!traits.svgish">
            <template v-if="raster && B.image">
                <ImageSlice v-if="B.fit === 'slice'" :image="B.image" :slice="B.slice" :opacity="B.opacity" />
                <img v-else class="bg-img" :src="B.image" alt="" :draggable="false" :style="imageStyle" />
            </template>
        </template>
        <template v-else-if="traits.shaped">
            <SvgSlice v-if="design.shape.clip === 'ribbon'" :markup="ribbonMarkup(design)" :pct="RIBBON_SLICE" />
            <svg v-else class="bg-svg" viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden="true">
                <path class="blob-path" d="M30 25C100 0 320 5 365 35C405 65 385 125 320 140C240 155 90 152 40 128C0 105 -15 50 30 25Z" :fill="B.colour" :fill-opacity="B.opacity / 100" />
            </svg>
        </template>
        <template v-else-if="traits.customSvg && B.svg">
            <SvgSlice v-if="B.fit === 'slice'" :markup="B.svg" :pct="B.slice" />
            <svg v-else-if="single" v-bind="single.attrs" aria-hidden="true">
                <SvgNodes :nodes="single.children" />
            </svg>
        </template>
        <div v-if="B.scrim" class="scrim" :style="scrimStyle" />
    </div>
</template>

<script setup lang="ts">
// The .bg layer of a box or full-frame panel: image, built-in shape, custom SVG and the text scrim.
import { computed, type CSSProperties } from 'vue';
import type { Design } from '../../shared/design/Design';
import { panelTraits } from '../panelTraits';
import { RIBBON_SLICE } from '../svg/RIBBON_SLICE';
import { ribbonMarkup } from '../svg/ribbonMarkup';
import { sanitizeSvg } from '../svg/sanitizeSvg';
import ImageSlice from './ImageSlice.vue';
import SvgNodes from './SvgNodes.vue';
import SvgSlice from './SvgSlice.vue';

const props = defineProps<{ design: Design }>();
const B = props.design.background;
const L = props.design.layout;
const traits = panelTraits(props.design);
/** an image or GIF is drawn in a clipped layer */
const raster = !traits.svgish && (B.type === 'image' || B.type === 'gif');
const IMAGE_FIT: Record<string, CSSProperties['objectFit']> = { cover: 'cover', contain: 'contain', stretch: 'fill' };
const imageStyle: CSSProperties = { opacity: String(B.opacity / 100), objectFit: IMAGE_FIT[B.fit] || 'cover' };
const PRESERVE: Record<string, string> = { stretch: 'none', contain: 'xMidYMid meet', cover: 'xMidYMid slice' };

/** a custom SVG as one piece: its own attributes, then what the design says about fitting */
const single = computed(() => {
    if (!traits.customSvg || !B.svg || B.fit === 'slice') return null;
    const svg = sanitizeSvg(B.svg);
    if (!svg) return null;
    return {
        attrs: { ...svg.root.attrs, preserveAspectRatio: PRESERVE[B.fit] || 'none', class: B.fit === 'cover' ? 'bg-svg bg-svg-crop' : 'bg-svg' },
        children: svg.root.children,
    };
});

const dark = 'rgba(10, 12, 16, 0.88)';
const scrimStyle =
    L.align === 'right'
        ? { right: '0', width: '72%', background: `linear-gradient(270deg, ${dark}, rgba(10, 12, 16, 0))` }
        : L.align === 'center'
          ? { left: '0', width: '100%', background: `linear-gradient(0deg, ${dark}, rgba(10, 12, 16, 0) 85%)` }
          : { left: '0', width: '72%', background: `linear-gradient(90deg, ${dark}, rgba(10, 12, 16, 0))` };
</script>
