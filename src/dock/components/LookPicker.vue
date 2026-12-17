<template>
    <FieldRow label="Look">
        <div class="chip-groups">
            <div class="chips" role="group" aria-label="Look">
                <button
                    v-for="(pr, i) in PRESETS" :key="pr.id" type="button" class="chip" :title="pr.name" :aria-label="'Look: ' + pr.name"
                    :aria-pressed="lookPressed(panel, 'preset', pr.id)" @click="pick(pr.id)"
                >
                    <PanelThumb class="chip-thumb" :panel="presetSamples[i]" />
                    <span>{{ pr.name }}</span>
                </button>
            </div>
            <template v-if="library.length">
                <span class="sub-label">Your designs</span>
                <div class="chips" role="group" aria-label="Your designs">
                    <button
                        v-for="entry in library" :key="entry.id" type="button" class="chip" :title="entry.name"
                        :aria-label="'Look: ' + entry.name" :aria-pressed="lookPressed(panel, 'custom', entry.id)" @click="pickDesign(entry)"
                    >
                        <PanelThumb class="chip-thumb" :panel="samplePanel(entry.design, entry.sampleContent)" />
                        <span>{{ entry.name }}</span>
                    </button>
                </div>
            </template>
        </div>
    </FieldRow>
</template>

<script setup lang="ts">
// The thumbnails to switch a panel's look: the built-in presets and the user's saved designs.
import { computed } from 'vue';
import type { LibraryEntry } from '../../shared/model/LibraryEntry';
import type { Panel } from '../../shared/model/Panel';
import { PRESETS } from '../../shared/presets/PRESETS';
import { applyDesign } from '../../shared/presets/applyDesign';
import { applyPreset } from '../../shared/presets/applyPreset';
import { samplePanel } from '../../shared/presets/samplePanel';
import PanelThumb from '../../ui/thumb/PanelThumb.vue';
import { lookPressed } from '../model/lookPressed';
import { useDock } from '../composables/useDock';
import FieldRow from './FieldRow.vue';

const props = defineProps<{ panel: Panel; library: LibraryEntry[] }>();
/** the design was replaced: the card body works out again which fields it needs */
const emit = defineEmits<{ changed: [] }>();
const dock = useDock();

/** each preset drawn with its sample text, as this panel (so tools and settings behave the same) */
const presetSamples = computed<Panel[]>(() =>
    PRESETS.map((pr) => ({ ...props.panel, design: pr.design, content: { ...samplePanel(pr.design, pr.sampleContent).content, imageWidth: 400 } })),
);

function pick(presetId: string) {
    dock.edit(props.panel.id, (p) => applyPreset(p, presetId));
    emit('changed');
}

function pickDesign(entry: LibraryEntry) {
    dock.edit(props.panel.id, (p) => applyDesign(p, entry.design, entry.sampleContent || undefined, { kind: 'custom', id: entry.id }));
    emit('changed');
}
</script>

<style lang="scss">
.chips { display: flex; gap: 6px; overflow-x: auto; padding: 2px 2px 8px; min-width: 0; scrollbar-width: thin; }
.chip { flex: none; width: 92px; background: var(--card-2); border: 1px solid var(--line-2); border-radius: 8px; padding: 4px; display: flex; flex-direction: column; gap: 4px; color: #c5c9d3; font-size: 10.5px; }
.chip .thumb { width: 100%; }
.chip[aria-pressed='true'] { border-color: var(--amber); color: var(--amber); background: #2a2f3a; }
.chip > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.chip-groups { min-width: 0; }
</style>
