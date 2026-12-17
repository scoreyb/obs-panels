<template>
    <span class="tb-icon" role="img" :aria-label="label" :title="label">
        <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
            <template v-if="name === 'bucket'">
                <path d="M3 9l5-5.5 5.5 5.5-4.5 4.5a1.5 1.5 0 0 1-2 0z" v-bind="stroke" />
                <path d="M13.8 11.6c.8 1 1.2 1.7 1.2 2.2a1.2 1.2 0 0 1-2.4 0c0-.5.4-1.2 1.2-2.2z" v-bind="stroke" />
            </template>
            <rect v-else-if="name === 'border'" x="2.5" y="2.5" width="11" height="11" rx="1.5" v-bind="stroke" stroke-width="2.5" />
            <path v-else d="M3 14V8a5 5 0 0 1 5-5h6" v-bind="stroke" stroke-width="2" />
        </svg>
    </span>
</template>

<script setup lang="ts">
// The small icon at the start of a toolbar capsule: a bucket (background), a frame (border) or a corner (radius).
defineProps<{ name: 'bucket' | 'border' | 'radius'; label: string }>();
const stroke = { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
</script>
