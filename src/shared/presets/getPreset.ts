import { PRESETS } from './PRESETS';
import type { Preset } from './Preset';

export function getPreset(id: string): Preset {
    return PRESETS.find((p) => p.id === id) || PRESETS[0];
}
