<template>
    <FieldRow :label="label" :for-id="id">
        <div class="inline">
            <SyncedInput :id="id" :model-value="isUpload ? '' : value" :placeholder="isUpload ? '(uploaded image)' : 'Image URL or upload'" @update:model-value="emit('update', $event)" />
            <label class="btn btn-small" :for="id + '-file'" tabindex="0" @keydown.enter.space.prevent="picker?.click()">Upload</label>
            <button type="button" class="btn btn-small btn-quiet" @click="emit('update', '')">Clear</button>
            <input :id="id + '-file'" ref="picker" type="file" accept="image/*" class="visually-hidden" @change="onFile" />
        </div>
    </FieldRow>
</template>

<script setup lang="ts">
// A URL box plus a file picker; uploaded images are stored as (downscaled) data URLs so no file paths are needed.
import { computed, ref } from 'vue';
import { fileToDataUrl } from '../../shared/files/fileToDataUrl';
import FieldRow from './FieldRow.vue';
import SyncedInput from '../../ui/components/SyncedInput.vue';

const props = defineProps<{ id: string; label: string; value: string }>();
const emit = defineEmits<{ update: [value: string]; error: [message: string] }>();

const picker = ref<HTMLInputElement | null>(null);
const isUpload = computed(() => props.value.startsWith('data:'));

async function onFile(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
        emit('update', await fileToDataUrl(file));
    } catch (err) {
        emit('error', (err as Error).message);
    }
}
</script>
