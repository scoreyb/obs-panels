<template>
    <div class="timeline">
        <div class="tl-head">
            <span>Timeline</span>
            <span>
                In {{ tl.inMs }} ms · hold
                <template v-if="autoHide > 0">{{ autoHide }} s</template>
                <template v-else>8 s (no auto-hide)</template>
                · out {{ tl.outMs }} ms
            </span>
        </div>
        <div class="tl-grid">
            <template v-for="row in tl.rows" :key="row.label">
                <span class="tl-label">
                    <template v-if="row.label === 'background'">Background</template>
                    <template v-else-if="row.label === 'tag'">Tag</template>
                    <template v-else-if="row.label === 'items'">Items</template>
                    <template v-else-if="row.label === 'ring'">Ring text</template>
                    <template v-else-if="row.label === 'title'">Title</template>
                    <template v-else-if="row.label === 'subtitle'">Subtitle</template>
                    <template v-else>Lines</template>
                </span>
                <div class="tl-track">
                    <span v-for="bar in row.bars" :key="bar.kind" class="tl-bar" :class="bar.kind" :style="{ left: bar.left + '%', width: bar.width + '%' }"></span>
                </div>
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
// The strip under the stage: the entrance, each layer's stagger, the hold and the exit, derived from the design.
import { computed } from 'vue';
import { useEditor } from '../composables/useEditor';
import { timelineRows } from '../model/timelineRows';

const editor = useEditor();
const autoHide = computed(() => editor.preview.value.autoHide);
const tl = computed(() => timelineRows(editor.design.value, editor.content.value, autoHide.value));
</script>

<style lang="scss">
.timeline { background: #111318; border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
.tl-head { display: flex; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 11.5px; color: var(--muted); }
.tl-grid { display: grid; grid-template-columns: 90px minmax(0, 1fr); gap: 6px 10px; align-items: center; font-size: 11.5px; color: #c5c9d3; }
.tl-track { position: relative; height: 10px; border-radius: 3px; background: #1a1d24; overflow: hidden; }
.tl-bar { position: absolute; top: 0; bottom: 0; }
.tl-bar.in { background: var(--amber); }
.tl-bar.hold { background: #3a3f4b; }
.tl-bar.out { background: #6b7280; }
</style>
