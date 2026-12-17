import type { PresetGroup } from './PresetGroup';
import { PRESET_GROUPS } from './PRESET_GROUPS';

export function getPresetGroup(id: string): PresetGroup | null {
    return PRESET_GROUPS.find((g) => g.id === id) || null;
}
