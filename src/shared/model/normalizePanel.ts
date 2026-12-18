// Panels saved by v2 of the app (position / margins / style / kind ...) are migrated in place by normalizePanel().

import { normalizeDesign } from '../design/normalizeDesign';
import { inferDesignRef } from '../designref/inferDesignRef';
import { normalizeDesignRef } from '../designref/normalizeDesignRef';
import { normalizeToolState } from '../../tools/normalizeToolState';
import { normalizePanelGroup } from '../group/normalizePanelGroup';
import { num } from '../validate/num';
import type { Panel } from './Panel';
import { deriveName } from './deriveName';
import { isLegacyPanel } from './isLegacyPanel';
import { migrateV2 } from './migrateV2';
import { newId } from './newId';
import { normalizeContentFor } from './normalizeContentFor';

export function normalizePanel(raw?: unknown): Panel {
    const src: Record<string, any> = isLegacyPanel(raw) ? migrateV2(raw as Record<string, any>) : raw && typeof raw === 'object' ? (raw as Record<string, any>) : {};
    const design = normalizeDesign(src.design);
    const group = normalizePanelGroup(src.group);
    // an attachment only means something inside a group
    if (!group) delete design.layout.attach;
    const content = normalizeContentFor(design, src.content);
    const name = typeof src.name === 'string' && src.name.trim() ? src.name.trim().slice(0, 100) : deriveName(design, content);
    return {
        id: typeof src.id === 'string' && src.id ? src.id : newId(),
        name,
        display: src.display === true,
        ...(src.locked === true ? { locked: true } : {}),
        autoHide: num(src.autoHide, 0, 0, 86400),
        shownAt: typeof src.shownAt === 'number' && Number.isFinite(src.shownAt) && src.shownAt >= 0 ? src.shownAt : null,
        toolState: normalizeToolState(src.toolState),
        // a panel without a reference that still equals its preset uses it (a saved design is looked for in normalizeState)
        designRef: normalizeDesignRef(src.designRef) ?? inferDesignRef(design),
        ...(group ? { group } : {}),
        content,
        design,
    };
}
