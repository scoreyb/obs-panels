<template>
    <div ref="root" class="astage">
        <PanelRender
            v-for="(panel, index) in panels" :key="panel.id" :ref="(el) => setRender(panel.id, el)" static :scroll="false" :ticking="false" keep-layout
            :panel="panel" :z-index="index + 1" :place="attachPlace(panel, layout.placements.value)" @built="layout.refresh()"
        />
    </div>
</template>

<script setup lang="ts">
// The panels of one group drawn together, still, in a 1920x1080 stage, each placed against the others (thumbnails of a group, and
// the off-screen measuring of the dock). Every panel needs `group` for its attachment to count.
import { nextTick, onMounted, ref, watch } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import { attachPlace } from '../attachPlace';
import { useAttachLayout } from '../composables/useAttachLayout';
import PanelRender from './PanelRender.vue';

const props = defineProps<{ panels: Panel[] }>();
const root = ref<HTMLElement | null>(null);
const renders = new Map<string, InstanceType<typeof PanelRender>>();
const setRender = (id: string, el: unknown) => (el ? renders.set(id, el as InstanceType<typeof PanelRender>) : renders.delete(id));
const layout = useAttachLayout(
    () => props.panels.map((p) => ({
        id: p.id,
        group: p.group?.instanceId ?? null,
        key: p.group?.memberId ?? p.id,
        attach: p.design.layout.attach ?? null,
        offset: { x: p.design.layout.offsetX, y: p.design.layout.offsetY },
        slot: () => renders.get(p.id)?.slot ?? null,
    })),
    () => root.value,
);
watch(() => props.panels, () => nextTick(layout.refresh));
onMounted(layout.refresh);
defineExpose({
    /** the box of every panel in the stage (design px), measured now */
    boxes() {
        layout.now();
        return layout.placements.value;
    },
});
</script>

<style lang="scss">
.astage { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: hidden; }
</style>
