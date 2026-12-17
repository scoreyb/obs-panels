/** Is this a panel saved by v2 of the app (position / margins / style / kind ...)? */
export function isLegacyPanel(raw: unknown): boolean {
    const r = raw as Record<string, any> | null;
    return !!r && typeof r === 'object' && !r.design && (r.position !== undefined || r.style !== undefined || r.margins !== undefined || r.kind !== undefined || (r.content && typeof r.content.title === 'object' && r.content.title !== null));
}
