<template>
    <div class="ctl">
        <label :for="id">{{ label }}</label>
        <div class="inline">
            <input :id="id" type="color" class="colour" :value="hex || '#ffffff'" @input="editor.set(path, ($event.target as HTMLInputElement).value)" />
            <span class="mono-val">{{ hex || value }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
// A colour picker with its hex value, bound to a colour at a path in the design.
import { computed, useId } from 'vue';
import { useEditor } from '../../composables/useEditor';
import { getPath } from '../../model/getPath';
import { normalizeHex } from '../../model/normalizeHex';

const props = defineProps<{ label: string; path: string }>();
const editor = useEditor();
const id = useId();
const value = computed(() => String(getPath(editor.design.value, props.path)));
const hex = computed(() => normalizeHex(value.value));
</script>
