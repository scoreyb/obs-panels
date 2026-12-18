<template>
    <template v-if="note">
        <span aria-hidden="true">·</span>
        <span class="phase-note" role="status" :data-phase="note">
            <template v-if="note === 'leaving'">Leaving…</template>
            <template v-else>Coming on…</template>
        </span>
    </template>
</template>

<script setup lang="ts">
// "Leaving…" or "Coming on…" at the end of a card's meta line while the view plays a transition, so it is clear why the next panel
// has not appeared yet. It joins an existing line, so the card never changes height.
import { computed } from 'vue';
import type { Panel } from '../../shared/model/Panel';
import { useDock } from '../composables/useDock';
import { phaseNote } from '../model/phaseNote';

const props = defineProps<{ panel: Panel; now: number }>();
const dock = useDock();
const note = computed(() => phaseNote(props.panel, dock.phases.value, props.now));
</script>

<style lang="scss">
.meta .phase-note { flex: none; color: var(--amber); }
</style>
