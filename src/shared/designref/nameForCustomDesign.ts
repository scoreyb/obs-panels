/** The name a new custom design gets: the name field, with " (custom)" added when it is just the preset's name (or empty). */
export function nameForCustomDesign(name: string, presetName: string | null): string {
    const clean = name.trim();
    if (!clean) return (presetName ?? 'Untitled design') + (presetName ? ' (custom)' : '');
    return presetName !== null && clean === presetName ? clean + ' (custom)' : clean;
}
