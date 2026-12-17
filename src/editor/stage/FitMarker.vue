<template>
    <div class="fit-marker" :class="{ info: bad && !cut }" role="status" :hidden="!bad">
        <template v-if="!bad"></template>
        <template v-else-if="fit && cut">Text doesn't fit — <template v-if="fit.grewToMax">grew to max, </template>cut off</template>
        <template v-else-if="fit?.state === 'scrolling'">Scrolling to fit</template>
        <template v-else-if="fit && fit.grewToMax">Text grew to max, shrunk to {{ percent }}% to fit</template>
        <template v-else-if="fit">Text shrunk to {{ percent }}% to fit</template>
    </div>
</template>

<script setup lang="ts">
// The note over the stage when the text does not fit the panel at its designed size: red when part of it is cut off,
// amber when it was shrunk, grew to its maximum or scrolls to fit.
import { computed } from 'vue';
import type { FitResult } from '../../view/fit/FitResult';

const props = defineProps<{ fit: FitResult | null }>();
const bad = computed(() => !!props.fit && props.fit.overflow);
const cut = computed(() => bad.value && !!props.fit!.cut);
const percent = computed(() => Math.round((props.fit?.scale ?? 1) * 100));
</script>

<style lang="scss">
.fit-marker, .fit-marker.info { background: #2a2210; border-color: var(--amber); color: #fde9b0; }
.fit-marker { background: #3b1114; border: 1px solid #ef4444; color: #fecaca; }
.fit-marker[hidden] { display: none; }
</style>
