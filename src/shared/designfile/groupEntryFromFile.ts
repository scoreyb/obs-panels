import type { GroupEntry } from '../group/GroupEntry';
import { normalizeGroupEntry } from '../group/normalizeGroupEntry';
import { newId } from '../model/newId';
import type { ParsedGroupFile } from './ParsedGroupFile';

/** A library group for a parsed group file. */
export function groupEntryFromFile(parsed: ParsedGroupFile): GroupEntry {
    return normalizeGroupEntry({ id: newId(), name: parsed.name, members: parsed.members, createdAt: Date.now() });
}
