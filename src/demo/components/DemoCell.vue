<template>
    <div class="cell">
        <div ref="wrap" class="stage-wrap">
            <div class="stage" :style="{ transform: `scale(${scale})`, background }">
                <PanelRender ref="render" :panel="panel" />
            </div>
        </div>
        <div class="meta">
            <span class="name">{{ preset.name }}</span>
            <span class="desc">{{ preset.description }}</span>
        </div>
        <div class="buttons">
            <button type="button" @click="replay">Replay in</button>
            <button type="button" @click="out">Out</button>
        </div>
    </div>
</template>

<script setup lang="ts">
// One preset in its own 1920x1080 stage, drawn by the same component as the view, with buttons to replay its entrance and exit.
import { computed, onMounted, ref } from 'vue';
import { normalizePanel } from '../../shared/model/normalizePanel';
import { BACKDROPS } from '../../shared/presets/BACKDROPS';
import type { Preset } from '../../shared/presets/Preset';
import PanelRender from '../../view/components/PanelRender.vue';
import { useStageScale } from '../../view/composables/useStageScale';

const props = defineProps<{ preset: Preset }>();

const wrap = ref<HTMLElement | null>(null);
const render = ref<InstanceType<typeof PanelRender> | null>(null);
const scale = useStageScale(wrap);
const background = computed(() => BACKDROPS[props.preset.id] || '#222');
const panel = normalizePanel({ id: 'demo-' + props.preset.id, display: true, design: props.preset.design, content: props.preset.sampleContent });

/** the entrance again from the start */
function replay() {
    render.value?.play(false, false);
    requestAnimationFrame(() => render.value?.play(true, true));
}
onMounted(() => render.value?.play(true, true));
const out = () => render.value?.play(false, true);

defineExpose({ replay });
</script>

<style lang="scss">
.cell { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.stage-wrap { position: relative; aspect-ratio: 16 / 9; overflow: hidden; border-radius: 10px; border: 1px solid #262a33; }
.stage { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; overflow: hidden; }
.meta { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.meta .name { font-weight: 600; font-size: 15px; }
.meta .desc { font-size: 12px; color: #9aa1af; }
.buttons { display: flex; gap: 8px; }
</style>
