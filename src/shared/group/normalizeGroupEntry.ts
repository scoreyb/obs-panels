import { newId } from '../model/newId';
import { num } from '../validate/num';
import type { GroupEntry } from './GroupEntry';
import { normalizeGroupMembers } from './normalizeGroupMembers';

/** A saved group: { id, name, members, createdAt }. */
export function normalizeGroupEntry(raw?: unknown): GroupEntry {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    return {
        id: typeof r.id === 'string' && r.id ? r.id : newId(),
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 100) : 'Untitled group',
        members: normalizeGroupMembers(r.members),
        createdAt: num(r.createdAt, Date.now(), 0, 8.64e15),
    };
}
