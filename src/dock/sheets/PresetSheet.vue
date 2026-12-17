<template>
    <ModalSheet ref="sheet" title="Add from preset" @close="emit('close')">
        <div class="picker">
            <button v-for="(pr, i) in PRESETS" :key="pr.id" type="button" class="picker-item" @click="pickPreset(pr.id)">
                <PanelThumb class="picker-thumb" :panel="presetSamples[i]" />
                <span class="picker-name">{{ pr.name }}</span>
                <span class="picker-desc">{{ pr.description }}</span>
            </button>
        </div>
        <template v-if="library.length">
            <h3 class="sub-head">Your designs</h3>
            <div class="picker">
                <button v-for="entry in library" :key="entry.id" type="button" class="picker-item" @click="pickDesign(entry)">
                    <PanelThumb class="picker-thumb" :panel="samplePanel(entry.design, entry.sampleContent)" />
                    <span class="picker-name">{{ entry.name }}</span>
                    <span class="picker-desc">Saved design</span>
                </button>
            </div>
        </template>
        <h3 class="sub-head">Groups</h3>
        <div class="picker">
            <button v-for="g in groups" :key="g.ref.kind + g.ref.id" type="button" class="picker-item" @click="pickGroup(g)">
                <GroupThumb class="picker-thumb" :members="g.members" />
                <span class="picker-name">{{ g.name }}</span>
                <span class="picker-desc">{{ g.description }}</span>
            </button>
        </div>
    </ModalSheet>
</template>

<script setup lang="ts">
// The sheet opened by "+ From preset": the built-in looks, then the user's saved designs, then the groups (several panels at once).
import { computed, ref } from 'vue';
import type { GroupMember } from '../../shared/group/GroupMember';
import type { GroupRef } from '../../shared/group/GroupRef';
import { PRESET_GROUPS } from '../../shared/group/PRESET_GROUPS';
import GroupThumb from '../../ui/thumb/GroupThumb.vue';
import type { LibraryEntry } from '../../shared/model/LibraryEntry';
import { PRESETS } from '../../shared/presets/PRESETS';
import { samplePanel } from '../../shared/presets/samplePanel';
import PanelThumb from '../../ui/thumb/PanelThumb.vue';
import { useDock } from '../composables/useDock';
import ModalSheet from '../../ui/sheets/ModalSheet.vue';

const emit = defineEmits<{ close: [] }>();
const dock = useDock();
const sheet = ref<InstanceType<typeof ModalSheet> | null>(null);

const library = computed(() => dock.state.value.designs);
const presetSamples = PRESETS.map((pr) => samplePanel(pr.design, { ...pr.sampleContent, imageWidth: 400 }));

/** the built-in groups, then the saved ones */
const groups = computed(() => [
    ...PRESET_GROUPS.map((g) => ({ ref: { kind: 'preset', id: g.id } as GroupRef, name: g.name, description: g.description, members: g.members })),
    ...dock.state.value.groups.map((g) => ({ ref: { kind: 'custom', id: g.id } as GroupRef, name: g.name, description: g.members.length + ' panels', members: g.members })),
]);

function pickGroup(g: { ref: GroupRef; members: GroupMember[] }) {
    sheet.value?.close();
    dock.addGroup(g, g.ref);
}

function pickPreset(id: string) {
    sheet.value?.close();
    dock.addPanel(id);
}

function pickDesign(entry: LibraryEntry) {
    sheet.value?.close();
    dock.addFromDesign(entry);
}
</script>

<style lang="scss">
.picker { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.picker-item { text-align: left; background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 8px; display: flex; flex-direction: column; gap: 4px; min-height: 44px; }
.picker-item:hover { border-color: var(--amber); }
.picker-item .picker-thumb { width: 100%; border-radius: 6px; }
.picker-name { font-weight: 600; font-size: 13px; }
.picker-desc { font-size: 11px; color: var(--muted); }
</style>
