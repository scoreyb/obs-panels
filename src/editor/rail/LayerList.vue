<template>
    <div class="layers">
        <button v-for="l in rows" :key="l.key" type="button" class="layer-btn" @click="editor.openTab(l.tab)">
            <span>
                <template v-if="l.key === 'title'">Title</template>
                <template v-else-if="l.key === 'lines'">Subtitle / lines</template>
                <template v-else-if="l.key === 'accent'">Accent &amp; border</template>
                <template v-else-if="l.key === 'background'">Background</template>
                <template v-else-if="l.key === 'logo'">Logo</template>
                <template v-else>Ticker items</template>
            </span>
            <span class="layer-kind">
                <template v-if="l.tab === 'style'">Fill</template>
                <template v-else-if="l.tab === 'shape'">Shape</template>
                <template v-else>Text</template>
            </span>
        </button>
    </div>
</template>

<script setup lang="ts">
// The layers the draft has; each opens the inspector tab that styles it.
import { computed } from 'vue';
import { useEditor } from '../composables/useEditor';
import { layerRows } from '../model/layerRows';

const editor = useEditor();
const rows = computed(() => layerRows(editor.design.value, editor.content.value));
</script>

<style lang="scss">
.layers { display: flex; flex-direction: column; gap: 6px; }
.layer-btn { display: flex; justify-content: space-between; min-height: 36px; padding: 7px 10px; border-radius: 6px; background: transparent; border: 0; color: var(--text); font-size: 12.5px; text-align: left; }
.layer-btn:hover { background: #1c2029; }
.layer-kind { color: #7d8494; }
</style>
