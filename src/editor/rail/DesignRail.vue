<template>
    <aside class="rail" aria-label="Start from">
        <div class="mono-label">START FROM</div>
        <div class="rail-list">
            <RailItem
                v-for="(p, i) in PRESETS" :key="p.id" :panel="presetPanels[i]" :name="p.name" :pressed="design.presetId === p.id"
                @click="editor.pickPreset(p)"
            >{{ p.description }}</RailItem>
        </div>
        <div class="mono-label rail-sub" :hidden="!library.length">YOUR DESIGNS</div>
        <div class="rail-list" :hidden="!library.length">
            <div v-for="e in library" :key="e.id" class="rail-row">
                <RailItem :panel="samplePanel(e.design, e.sampleContent)" :name="e.name" :pressed="editor.origin.value?.kind === 'custom' && editor.origin.value.id === e.id" @click="editor.pickEntry(e)">Saved design</RailItem>
                <ConfirmButton class="btn-small btn-danger rail-del" :aria-label="'Delete saved design ' + e.name" title="Delete saved design" @confirm="editor.deleteEntry(e.id)">
                    ✕
                    <template #armed>Sure?</template>
                </ConfirmButton>
            </div>
        </div>
        <div class="mono-label rail-sub">GROUPS</div>
        <div class="rail-list">
            <a
                v-for="g in PRESET_GROUPS" :key="g.id" class="rail-item" :href="'editor.html?group=preset:' + encodeURIComponent(g.id)" @click.prevent="editor.openPage('editor.html?group=preset:' + encodeURIComponent(g.id))"
                :aria-current="isOpen('preset', g.id) ? 'true' : undefined" :aria-pressed="isOpen('preset', g.id)"
            >
                <GroupThumb class="rail-thumb" :members="g.members" />
                <span class="rail-text">
                    <span class="rail-name">{{ g.name }}</span>
                    <span class="rail-note">Group · {{ g.members.length }} panels</span>
                </span>
            </a>
            <div v-for="g in editor.groups.value" :key="g.id" class="rail-row">
                <a class="rail-item" :href="'editor.html?group=' + encodeURIComponent(g.id)" @click.prevent="editor.openPage('editor.html?group=' + encodeURIComponent(g.id))" :aria-current="isOpen('custom', g.id) ? 'true' : undefined" :aria-pressed="isOpen('custom', g.id)">
                    <GroupThumb class="rail-thumb" :members="g.members" />
                    <span class="rail-text">
                        <span class="rail-name">{{ g.name }}</span>
                        <span class="rail-note">Your group · {{ g.members.length }} panels</span>
                    </span>
                </a>
                <ConfirmButton class="btn-small btn-danger rail-del" :aria-label="'Delete saved group ' + g.name" title="Delete saved group" @confirm="editor.deleteGroup(g.id)">
                    ✕
                    <template #armed>Sure?</template>
                </ConfirmButton>
            </div>
            <button type="button" class="btn btn-small rail-new-group" title="Start a group with the design you are editing as its first member" @click="editor.newGroup()">+ New group</button>
        </div>
        <button type="button" class="btn btn-small rail-import" @click="emit('import')">Import .obspanel…</button>
        <div class="mono-label rail-sub">LAYERS</div>
        <LayerList />
    </aside>
</template>

<script setup lang="ts">
// The left rail: START FROM (the built-in looks and the saved designs; picking one replaces the draft's design), importing
// a .obspanel file, and the draft's LAYERS.
import { computed } from 'vue';
import ConfirmButton from '../../ui/components/ConfirmButton.vue';
import { PRESETS } from '../../shared/presets/PRESETS';
import { samplePanel } from '../../shared/presets/samplePanel';
import { useEditor } from '../composables/useEditor';
import { PRESET_GROUPS } from '../../shared/group/PRESET_GROUPS';
import GroupThumb from '../../ui/thumb/GroupThumb.vue';
import LayerList from './LayerList.vue';
import RailItem from './RailItem.vue';

const emit = defineEmits<{ import: [] }>();
const editor = useEditor();
const design = computed(() => editor.design.value);
const library = editor.library;
/** the group being edited is this one */
const isOpen = (kind: 'preset' | 'custom', id: string) => editor.groupDraft?.value.ref?.kind === kind && editor.groupDraft.value.ref.id === id;
/** each look drawn with its own sample text */
const presetPanels = PRESETS.map((p) => samplePanel(p.design, p.sampleContent));
</script>

<style lang="scss">
.rail { flex: 1 1 220px; max-width: 260px; border-right: 1px solid var(--line); background: #111318; padding: 16px; display: flex; flex-direction: column; gap: 10px; }
.rail-sub { margin-top: 10px; }
.rail-list { display: flex; flex-direction: column; gap: 6px; }
.rail-row { display: flex; gap: 4px; align-items: stretch; }
.rail-row .rail-item { flex: 1; min-width: 0; }
.rail-del { align-self: center; min-width: 36px; }
.rail-item { display: flex; gap: 10px; align-items: center; padding: 6px; border-radius: 8px; background: transparent; border: 1px solid var(--line); text-align: left; min-height: 44px; color: var(--text); }
.rail a.rail-item { text-decoration: none; }
.rail-item[aria-pressed='true'] { background: #1c2029; border-color: var(--amber); }
.rail .rail-thumb { width: 54px; }
.rail-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.rail-name { font-weight: 600; }
.rail-note { font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rail-import { align-self: flex-start; }
.rail-new-group { align-self: flex-start; }

@media (max-width: 1099px) {
    .rail { max-width: none; flex: none; border: 0; border-top: 1px solid var(--line); }
    .rail-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
}
</style>
