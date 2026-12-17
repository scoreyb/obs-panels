<template>
    <button type="button" class="rail-item" :aria-pressed="pressed">
        <PanelThumb class="rail-thumb" :panel="panel" />
        <span class="rail-text">
            <span class="rail-name">{{ name }}</span>
            <span class="rail-note"><slot /></span>
        </span>
    </button>
</template>

<script setup lang="ts">
// One look in the rail: a thumbnail, its name and (as the slot) a short note.
import type { Panel } from '../../shared/model/Panel';
import PanelThumb from '../../ui/thumb/PanelThumb.vue';

defineProps<{ panel: Panel; name: string; pressed: boolean }>();
</script>
