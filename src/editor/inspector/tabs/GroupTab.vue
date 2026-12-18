<template>
    <p class="hint">Every member of this group. Same slot name = they replace each other on air (members with the same slot replace each other on air).</p>
    <datalist :id="listId">
        <option v-for="s in slots" :key="s" :value="s"></option>
    </datalist>
    <div v-for="m in editor.groupDraft!.value.members" :key="m.memberId" class="group-member" :class="{ open: editor.activeMember.value === m.memberId }">
        <div class="ctl">
            <label :for="'gm-name-' + m.memberId">Name</label>
            <input :id="'gm-name-' + m.memberId" class="input" type="text" maxlength="60" :value="m.name" :aria-label="'Name of ' + m.name" @input="editor.setMemberName(m.memberId, ($event.target as HTMLInputElement).value)" />
        </div>
        <div class="ctl">
            <label :for="'gm-slot-' + m.memberId">Slot</label>
            <input
                :id="'gm-slot-' + m.memberId" class="input" type="text" maxlength="40" placeholder="none" :list="listId" :value="m.slot" :aria-label="'Slot of ' + m.name"
                @input="editor.setMemberSlot(m.memberId, ($event.target as HTMLInputElement).value)"
            />
        </div>
        <div class="ctl">
            <span class="label">Position</span>
            <button type="button" class="btn btn-small member-attach" :title="'Open the Layout tab of ' + m.name" @click="open(m.memberId)">
                <template v-if="m.attachedTo">↑ attached to {{ m.attachedTo }}</template>
                <template v-else>own position</template>
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
// The Group tab (only while a group is being edited): every member's name, slot and what it is attached to, in one place.
import { computed, useId } from 'vue';
import { useEditor } from '../../composables/useEditor';

const editor = useEditor();
const listId = useId();
/** the slot names in use, offered when typing one */
const slots = computed(() => [...new Set(editor.groupDraft!.value.members.map((m) => m.slot).filter(Boolean))]);

function open(memberId: string) {
    editor.switchMember(memberId);
    editor.openTab('layout');
}
</script>

<style lang="scss">
.group-member { display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid var(--line); border-radius: 8px; }
.group-member.open { border-color: var(--amber); }
.member-attach { text-align: left; }
</style>
