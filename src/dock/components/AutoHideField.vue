<template>
    <FieldRow label="Auto-hide">
        <div class="inline">
            <button
                v-for="[secs, label] in AUTO_HIDE" :key="secs" type="button" class="chip-btn" :data-secs="secs"
                :aria-pressed="autoHide === secs" @click="pick(secs)"
            >{{ label }}</button>
            <SyncedInput :key="cleared" type="number" min="1" max="3600" class="input-small" aria-label="Custom auto-hide in seconds" placeholder="custom s" :model-value="custom" @update:model-value="onCustom" />
        </div>
    </FieldRow>
</template>

<script setup lang="ts">
// Seconds until a panel hides itself once it is live: a few shortcuts and a box for any other value.
import { computed, ref } from 'vue';
import { AUTO_HIDE } from '../model/AUTO_HIDE';
import FieldRow from './FieldRow.vue';
import SyncedInput from '../../ui/components/SyncedInput.vue';

const props = defineProps<{ autoHide: number }>();
const emit = defineEmits<{ update: [seconds: number] }>();

/** the box only shows values that have no shortcut */
const custom = computed(() => (AUTO_HIDE.some((a) => a[0] === props.autoHide) ? '' : String(props.autoHide)));
/** a shortcut clears the custom box, even one that still shows what was typed */
const cleared = ref(0);
function pick(secs: number) {
    cleared.value++;
    emit('update', secs);
}
const onCustom = (text: string) => emit('update', Math.max(0, Math.round(Number(text) || 0)));
</script>

<style lang="scss">
.chip-btn { min-height: 36px; background: var(--card-2); border: 1px solid var(--line-2); color: #c5c9d3; border-radius: 6px; padding: 5px 11px; font-size: 11.5px; }
.chip-btn[aria-pressed='true'] { background: #2a2f3a; border-color: var(--amber); color: var(--amber); }
</style>
