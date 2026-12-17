<template>
    <div class="tb-cap" role="group" :aria-label="label" :title="label"><slot /></div>
</template>

<script setup lang="ts">
// A capsule groups the controls that edit one property: its icon (or glyph) and every control for it.
defineProps<{ label: string }>();
</script>
