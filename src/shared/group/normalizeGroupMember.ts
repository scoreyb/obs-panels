import { normalizeDesign } from '../design/normalizeDesign';
import { hasText } from '../model/hasText';
import { normalizeContentFor } from '../model/normalizeContentFor';
import { isObj } from '../validate/isObj';
import type { GroupMember } from './GroupMember';

/** One member of a group; `fallbackId` names it when the raw one has no usable id. */
export function normalizeGroupMember(raw: unknown, fallbackId: string): GroupMember {
    const r = isObj(raw) ? raw : {};
    const design = normalizeDesign({ ...(isObj(r.design) ? r.design : {}), presetId: null });
    const slot = typeof r.slot === 'string' ? r.slot.trim().slice(0, 40) : '';
    return {
        memberId: typeof r.memberId === 'string' && r.memberId && r.memberId.length <= 100 ? r.memberId : fallbackId,
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 100) : 'Member',
        design,
        sampleContent: hasText(r.sampleContent) ? normalizeContentFor(design, r.sampleContent) : null,
        ...(slot ? { slot } : {}),
    };
}
