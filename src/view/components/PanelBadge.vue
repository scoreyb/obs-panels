<template>
    <svg viewBox="0 0 100 100" class="badge-svg" aria-hidden="true">
        <defs>
            <path :id="ringId" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1 -76 0" />
        </defs>
        <circle cx="50" cy="50" r="48" :fill="B.colour" :fill-opacity="B.opacity / 100" />
        <g class="a-spin">
            <text :font-family="FONTS[design.type.bodyFont].stack" font-size="8.4" font-weight="500" :fill="B.colour2" letter-spacing="2">
                <textPath :href="'#' + ringId" textLength="236" lengthAdjust="spacing">
                    <BoundText :template="content.label" :map="ring" />
                </textPath>
            </text>
        </g>
        <circle cx="50" cy="50" r="27" :fill="B.colour2" />
    </svg>
    <div class="badge-centre">
        <img v-if="content.logo" :src="content.logo" alt="" />
        <div v-else-if="content.title" :style="title">
            <BoundText :template="content.title" />
        </div>
    </div>
</template>

<script setup lang="ts">
// A badge: a circle with a ring of rotating text and a logo or short title in the middle.
import type { Design } from '../../shared/design/Design';
import { FONTS } from '../../shared/design/FONTS';
import type { PanelContent } from '../../shared/model/PanelContent';
import { nextUid } from '../nextUid';
import { titleStyle } from '../titleStyle';
import BoundText from './BoundText.vue';

const props = defineProps<{ design: Design; content: PanelContent }>();
const B = props.design.background;
const ringId = 'ring' + nextUid();
const title = titleStyle(props.design.type);
const ring = (label: string) => {
    const unit = (label || ' ').toUpperCase() + ' · ';
    return unit.repeat(Math.max(1, Math.round(236 / (unit.length * 7.2))));
};
</script>
