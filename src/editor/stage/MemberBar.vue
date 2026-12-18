<template>
    <div v-if="editor.groupDraft" ref="bar" class="ghost-row member-bar" role="group" aria-label="Group members">
        <span class="ghost-label">Member</span>
        <span v-for="(m, i) in members" :key="m.memberId" class="menu-host">
            <button type="button" class="seg member-chip" :aria-pressed="editor.activeMember.value === m.memberId" @click="editor.switchMember(m.memberId)">
                {{ m.name }}<span v-if="m.slot" class="slot-badge" :title="'Slot ' + m.slot">{{ m.slot }}</span>
            </button>
            <button
                type="button" class="seg member-more" :aria-label="'Menu of ' + m.name" aria-haspopup="menu" :aria-expanded="menu === m.memberId"
                @click="toggle(m.memberId)"
            >⋯</button>
            <div v-if="menu === m.memberId" class="menu" role="menu" :aria-label="'Member ' + m.name">
                <label class="menu-field">
                    <span>Rename</span>
                    <input class="input" type="text" maxlength="60" aria-label="Member name" :value="m.name" @input="editor.setMemberName(m.memberId, ($event.target as HTMLInputElement).value)" @keydown.enter="menu = null" />
                </label>
                <button type="button" class="menu-item" role="menuitem" :disabled="i === 0" @click="editor.moveMember(m.memberId, -1)">Move left</button>
                <button type="button" class="menu-item" role="menuitem" :disabled="i === members.length - 1" @click="editor.moveMember(m.memberId, 1)">Move right</button>
                <ConfirmButton class="btn-small btn-danger menu-item" :disabled="members.length < 2" :aria-label="'Remove ' + m.name" @confirm="remove(m.memberId)">
                    Remove member
                    <template #armed>Sure? What is attached to it stays in place</template>
                </ConfirmButton>
            </div>
        </span>
        <span class="menu-host">
            <button type="button" class="seg add-member" aria-haspopup="menu" :aria-expanded="menu === 'add'" :disabled="members.length >= MAX_GROUP_MEMBERS" @click="toggle('add')">+ Add member</button>
            <div v-if="menu === 'add'" class="menu menu-add" role="menu" aria-label="Add member">
                <button type="button" class="menu-item" role="menuitem" @click="add({ name: 'Copy of ' + current, design: editor.design.value, sampleContent: editor.content.value })">Duplicate this member</button>
                <button type="button" class="menu-item" role="menuitem" @click="add({ name: 'Classic', design: classic.design, sampleContent: classic.sampleContent })">Blank Classic</button>
                <div class="menu-head">From a preset look</div>
                <button v-for="p in PRESETS" :key="p.id" type="button" class="menu-item" role="menuitem" @click="add({ name: p.name, design: p.design, sampleContent: p.sampleContent })">{{ p.name }}</button>
                <template v-if="editor.library.value.length">
                    <div class="menu-head">From your designs</div>
                    <button v-for="e in editor.library.value" :key="e.id" type="button" class="menu-item" role="menuitem" @click="add({ name: e.name, design: e.design, sampleContent: e.sampleContent })">{{ e.name }}</button>
                </template>
            </div>
        </span>
    </div>
</template>

<script setup lang="ts">
// The MEMBER row above the stage while a group is edited: a chip per member (click to edit it; its slot shows as a badge), a menu
// per member (rename, move, remove) and "+ Add member" (from a look, one of your designs, a copy of this member or a blank Classic).
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import ConfirmButton from '../../ui/components/ConfirmButton.vue';
import { MAX_GROUP_MEMBERS } from '../../shared/group/MAX_GROUP_MEMBERS';
import { getPreset } from '../../shared/presets/getPreset';
import { PRESETS } from '../../shared/presets/PRESETS';
import { useEditor } from '../composables/useEditor';
import type { NewMember } from '../NewMember';

const editor = useEditor();
const bar = ref<HTMLElement | null>(null);
/** which menu is open: a member id, or 'add' */
const menu = ref<string | null>(null);
const classic = getPreset('classic');
const members = computed(() => editor.groupDraft?.value.members ?? []);
const current = computed(() => members.value.find((m) => m.memberId === editor.activeMember.value)?.name ?? '');

const toggle = (id: string) => (menu.value = menu.value === id ? null : id);
function add(m: NewMember) {
    editor.addMember(m);
    menu.value = null;
}
async function remove(id: string) {
    menu.value = null;
    await editor.removeMember(id);
}
function away(e: Event) {
    if (menu.value && bar.value && !(e.target as Element).closest('.menu-host')) menu.value = null;
}
function esc(e: KeyboardEvent) {
    if (e.key === 'Escape') menu.value = null;
}
onMounted(() => {
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
});
onBeforeUnmount(() => {
    document.removeEventListener('mousedown', away);
    document.removeEventListener('keydown', esc);
});
</script>

<style lang="scss">
.member-bar { position: relative; z-index: 5; }
.menu-host { position: relative; display: inline-flex; gap: 2px; }
.member-bar .member-chip { display: inline-flex; gap: 6px; align-items: center; }
.slot-badge { font: 600 10px var(--mono); padding: 0 5px; border-radius: 999px; border: 1px dashed #4a5470; color: #a9b8e8; }
.member-more { min-width: 28px; padding: 0 6px; }
.menu { position: absolute; top: 100%; left: 0; margin-top: 4px; z-index: 20; min-width: 200px; max-height: 340px; overflow: auto; display: flex; flex-direction: column; gap: 2px; padding: 6px; background: #181b21; border: 1px solid var(--line-2, #36405a); border-radius: 8px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5); }
.menu-field { display: flex; flex-direction: column; gap: 2px; font-size: 11px; color: var(--muted); padding: 2px; }
.menu-item { text-align: left; background: transparent; border: 0; border-radius: 6px; padding: 6px 8px; color: var(--text); min-height: 30px; }
.menu-item:hover:not(:disabled) { background: #232a3a; }
.menu-item:disabled { opacity: 0.4; }
.menu-head { font: 10.5px var(--mono); letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); padding: 6px 8px 2px; }
</style>
