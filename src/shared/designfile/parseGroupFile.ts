import { normalizeGroupMembers } from '../group/normalizeGroupMembers';
import { GROUP_FORMAT } from './GROUP_FORMAT';
import type { ParsedGroupFile } from './ParsedGroupFile';

/** Returns { name, members } (normalised, attachments that cannot work dropped). Throws a readable Error for anything else. */
export function parseGroupFile(text: string): ParsedGroupFile {
    let data;
    try {
        data = JSON.parse(text);
    } catch (e) {
        throw new Error('That is not valid JSON');
    }
    if (!data || typeof data !== 'object' || data.format !== GROUP_FORMAT) throw new Error('Not an OBS Panels group file');
    if (typeof data.version !== 'number' || data.version > 5) throw new Error('This group file was made by a newer version');
    const members = normalizeGroupMembers(data.members);
    if (!members.length) throw new Error('The group file has no members');
    return { name: typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 100) : 'Imported group', members };
}
