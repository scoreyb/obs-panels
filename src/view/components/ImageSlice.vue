<template>
    <div ref="box" class="bg-slice" :style="style" />
</template>

<script setup lang="ts">
// 9-slice an image or GIF with border-image (GIFs keep animating). The natural size is read once it loads.
import { inject, onMounted, ref } from 'vue';
import type { DesignSlice } from '../../shared/design/DesignSlice';
import type { SliceController } from '../fit/SliceController';
import { PanelContextKey } from '../PanelContextKey';

const props = defineProps<{ image: string; slice: DesignSlice; opacity: number }>();
const ctx = inject(PanelContextKey)!;
const box = ref<HTMLElement | null>(null);
const { top, right, bottom, left } = props.slice;
const style = {
    borderImageSource: `url("${props.image.replace(/"/g, '%22')}")`,
    borderImageSlice: `${top}% ${right}% ${bottom}% ${left}% fill`,
    opacity: String(props.opacity / 100),
};

const ctrl: SliceController = {
    nat: null,
    pct: props.slice,
    bg: null,
    designH: 0,
    apply(caps) {
        if (box.value) box.value.style.borderWidth = `${caps.t}px ${caps.r}px ${caps.b}px ${caps.l}px`;
    },
};

onMounted(() => {
    ctrl.bg = box.value!.parentElement;
    ctx.setSlice(ctrl);
    const probe = new Image();
    probe.onload = () => {
        ctrl.nat = { w: probe.naturalWidth || 100, h: probe.naturalHeight || 100 };
        ctx.requestFit();
    };
    probe.src = props.image;
});
</script>
