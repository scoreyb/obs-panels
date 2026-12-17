import type { ParamOption } from '../../shared/params/ParamOption';

/** The inverse of optionLines(): blank lines are skipped, a missing label is the value. */
export function parseOptions(text: string): ParamOption[] {
    const out: ParamOption[] = [];
    for (const line of text.split('\n')) {
        const i = line.indexOf('|');
        const value = (i < 0 ? line : line.slice(0, i)).trim();
        if (value) out.push({ value, label: i < 0 ? value : line.slice(i + 1).trim() || value });
    }
    return out;
}
