<template>
    <span class="state-readout" role="status" :hidden="!info">
        <template v-if="info">
            <template v-if="info.not">Not </template>{{ info.label }}
            <template v-if="info.hide">→ Panel hidden</template>
            <template v-else-if="info.result">→ {{ info.result }}</template>
        </template>
    </span>
</template>

<script setup lang="ts">
// Which of the design's states is showing on a live card, such as "clock: Finished → Show starting soon". Nothing for the default look.
import { computed } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import { stateReadout } from '../model/stateReadout';

const props = defineProps<{ panel: Panel; now: number }>();
const info = computed(() => stateReadout(props.panel, props.now));
</script>
