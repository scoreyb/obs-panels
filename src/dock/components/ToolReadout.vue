<template>
    <span class="readout" role="timer" :hidden="!info">
        <template v-if="info?.kind === 'countdown'"><template v-if="info.done">Done</template><template v-else>{{ info.text }} left</template></template>
        <template v-else-if="info?.kind === 'countup'">{{ info.text }} elapsed</template>
        <template v-else-if="info">{{ info.text }}</template>
    </span>
</template>

<script setup lang="ts">
// The small live readout under a card's name: a countdown's time left, a count up's time passed, or the current item of a rotating list.
import { computed } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import { toolReadout } from '../model/toolReadout';

const props = defineProps<{ panel: Panel; now: number }>();
const info = computed(() => toolReadout(props.panel, props.now));
</script>
