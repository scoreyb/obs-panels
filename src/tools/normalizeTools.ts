import type { ToolConfig } from './ToolConfig';
import { MAX_TOOLS } from './MAX_TOOLS';
import { normalizeTool } from './normalizeTool';

/** The design's tools: at most MAX_TOOLS, ids unique and different from every param id. */
export function normalizeTools(list: unknown, paramIds: string[] = []): ToolConfig[] {
    const taken = new Set(paramIds);
    const out: ToolConfig[] = [];
    for (const raw of Array.isArray(list) ? list : []) {
        const t = normalizeTool(raw, taken);
        if (!t) continue;
        taken.add(t.id);
        out.push(t);
        if (out.length >= MAX_TOOLS) break;
    }
    return out;
}
