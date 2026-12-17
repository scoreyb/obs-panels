<template>
    <div ref="wrap" class="thumb" aria-hidden="true">
        <div class="thumb-stage" :style="{ transform: `scale(${scale})`, background }">
            <AttachStage :panels="panels" />
        </div>
    </div>
</template>

<script setup lang="ts">
// A still thumbnail of a group: all its members drawn together, each against the others (see AttachStage). Sized like PanelThumb.
import { computed, ref } from 'vue';
import type { GroupMember } from '../../shared/group/GroupMember';
import { panelsFromGroup } from '../../shared/group/panelsFromGroup';
import { BACKDROPS } from '../../shared/presets/BACKDROPS';
import AttachStage from '../../view/components/AttachStage.vue';
import { useStageScale } from '../../view/composables/useStageScale';

const props = defineProps<{ members: GroupMember[] }>();
const wrap = ref<HTMLElement | null>(null);
const scale = useStageScale(wrap);
const panels = computed(() => panelsFromGroup({ members: props.members }, { kind: 'custom', id: 'thumb' }).map((p) => ({ ...p, display: true })));
const background = BACKDROPS.neutral;
</script>
