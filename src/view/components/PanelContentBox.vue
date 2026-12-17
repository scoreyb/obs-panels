<template>
    <div ref="el" class="content" :style="style">
        <img v-if="content.logo" class="logo" :src="content.logo" alt="" />
        <PanelText :design="design" :content="content" />
        <img v-if="content.image" class="layer picture" :src="content.image" alt="" :style="{ width: content.imageWidth + 'px' }" />
    </div>
</template>

<script setup lang="ts">
// The .content box of a box or full-frame panel: optional logo, the text, optional picture.
import { onMounted, ref } from 'vue';
import type { Design } from '../../shared/design/Design';
import type { PanelContent } from '../../shared/model/PanelContent';
import { FRAME } from '../../shared/design/FRAME';
import { contentPad } from '../fit/contentPad';
import { FLEX } from '../FLEX';
import PanelText from './PanelText.vue';

const props = defineProps<{ design: Design; content: PanelContent }>();
const L = props.design.layout;
const full = L.kind === 'fullframe';
const el = ref<HTMLElement | null>(null);

// base padding (top, right, bottom, left): a sliced background adds its cap sizes on top (see PanelFitter)
const padY = L.paddingY + (full ? (FRAME.height * L.safeMargin) / 100 : 0);
const padX = L.paddingX + (full ? (FRAME.width * L.safeMargin) / 100 : 0);
const style = {
    padding: `${padY}px ${padX}px`,
    alignItems: FLEX[L.align],
    justifyContent: L.valign === 'top' ? FLEX[L.valign] : 'safe ' + FLEX[L.valign],
};
onMounted(() => contentPad.set(el.value!, [padY, padX, padY, padX]));
</script>
