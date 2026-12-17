import type { Design } from '../design/Design';
import { isObj } from '../validate/isObj';
import { carryUnknown } from './carryUnknown';

/** carryUnknown() for a design and each of its fixed-shape parts. (params, tools and states are lists that are filtered on purpose.) */
export function carryDesign(raw: unknown, clean: Design): Design {
    if (!isObj(raw)) return clean;
    const attach = clean.layout.attach;
    carryUnknown(raw, clean);
    for (const key of ['layout', 'shape', 'background', 'type', 'animation'] as const) carryUnknown(raw[key], clean[key]);
    // an attachment that normalising dropped (a cycle, no group) stays dropped
    if (attach) clean.layout.attach = attach;
    else delete clean.layout.attach;
    carryUnknown(isObj(raw.shape) ? raw.shape.border : null, clean.shape.border);
    carryUnknown(isObj(raw.background) ? raw.background.slice : null, clean.background.slice);
    return clean;
}
