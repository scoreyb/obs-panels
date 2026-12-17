import type { GroupMember } from './GroupMember';

export interface PresetGroup {
    id: string;
    name: string;
    description: string;
    members: GroupMember[];
}
