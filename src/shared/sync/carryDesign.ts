import type { Design } from '../design/Design';
import { isObj } from '../validate/isObj';
import { carryUnknown } from './carryUnknown';

/** carryUnknown() for a design and each of its fixed-shape parts. (params and tools are lists that are filtered on purpose.) */
export function carryDesign(raw: unknown, clean: Design): Design {
    if (!isObj(raw)) return clean;
    carryUnknown(raw, clean);
    for (const key of ['layout', 'shape', 'background', 'type', 'animation'] as const) carryUnknown(raw[key], clean[key]);
    carryUnknown(isObj(raw.shape) ? raw.shape.border : null, clean.shape.border);
    carryUnknown(isObj(raw.background) ? raw.background.slice : null, clean.background.slice);
    return clean;
}
