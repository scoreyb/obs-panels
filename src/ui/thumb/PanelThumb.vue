<template>
    <div ref="wrap" class="thumb" aria-hidden="true">
        <div class="thumb-stage" :style="{ transform: `scale(${scale})`, background }">
            <PanelRender ref="render" static :scroll="false" :ticking="false" :panel="still" @fit="emit('fit', $event)" />
        </div>
    </div>
</template>

<script setup lang="ts">
// A still thumbnail of a panel: the real renderer drawing it into a 1920x1080 stage scaled down to the box.
// No entrance animation, no scrolling text, no ticking tools, and decorative loops are off, so thumbnails are cheap.
// Extra classes (picker-thumb, chip-thumb) go on the box; its size comes from the CSS.
import { computed, ref } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import { BACKDROPS } from '../../shared/presets/BACKDROPS';
import PanelRender from '../../view/components/PanelRender.vue';
import { useStageScale } from '../../view/composables/useStageScale';
import type { FitResult } from '../../view/fit/FitResult';

const props = defineProps<{ panel: Panel }>();
const emit = defineEmits<{ fit: [result: FitResult] }>();

const wrap = ref<HTMLElement | null>(null);
const render = ref<InstanceType<typeof PanelRender> | null>(null);
const scale = useStageScale(wrap, () => render.value?.fit());

const still = computed<Panel>(() => ({ ...props.panel, design: { ...props.panel.design, animation: { ...props.panel.design.animation, loop: false } } }));
const background = computed(() => BACKDROPS[props.panel.design.presetId ?? ''] || BACKDROPS.neutral);
</script>

<style lang="scss">
.thumb { position: relative; width: 72px; aspect-ratio: 16 / 9; border-radius: 5px; overflow: hidden; outline: 1px solid #262a33; outline-offset: -1px; background: #05070a; flex: none; }
.thumb-stage { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; overflow: hidden; pointer-events: none; }

@media (max-width: 360px) {
    .thumb { width: 56px; }
}
</style>
