type Part = { kind: 'y' | 'm' | 'd' | 'h' | 's' | 'ampm' | 'text'; len: number; text: string };

const PAD = (n: number, len: number) => String(n).padStart(len, '0');

function tokenize(pattern: string): Part[] {
    const parts: Part[] = [];
    let i = 0;
    while (i < pattern.length) {
        const rest = pattern.slice(i);
        const ampm = /^(am\/pm|a\/p)/i.exec(rest);
        if (ampm) {
            parts.push({ kind: 'ampm', len: ampm[0].length, text: ampm[0] });
            i += ampm[0].length;
            continue;
        }
        const ch = pattern[i];
        if (ch === '"') {
            const end = pattern.indexOf('"', i + 1);
            const stop = end < 0 ? pattern.length : end;
            parts.push({ kind: 'text', len: 0, text: pattern.slice(i + 1, stop) });
            i = stop + 1;
            continue;
        }
        if (ch === '\\' && i + 1 < pattern.length) {
            parts.push({ kind: 'text', len: 0, text: pattern[i + 1] });
            i += 2;
            continue;
        }
        const lower = ch.toLowerCase();
        if ('ymdhs'.includes(lower)) {
            let j = i;
            while (j < pattern.length && pattern[j].toLowerCase() === lower) j++;
            parts.push({ kind: lower as Part['kind'], len: j - i, text: pattern.slice(i, j) });
            i = j;
            continue;
        }
        parts.push({ kind: 'text', len: 0, text: ch });
        i++;
    }
    return parts;
}

/**
 * Format a date with a spreadsheet-style pattern, letters case-insensitive: yyyy yy, mmmm mmm mm m (month), dddd ddd
 * dd d, hh h, mm m (minutes when right after an hour or right before seconds), ss s, AM/PM or A/P (12-hour clock;
 * without it hours are 24-hour). "quoted text" and \x are literal; anything else is kept as it is.
 */
export function formatDatePattern(date: Date, pattern: string): string {
    const parts = tokenize(pattern);
    const twelve = parts.some((p) => p.kind === 'ampm');
    const fields = parts.filter((p) => p.kind !== 'text');
    let out = '';
    for (const p of parts) {
        const idx = fields.indexOf(p);
        switch (p.kind) {
            case 'text':
                out += p.text;
                break;
            case 'y':
                out += p.len <= 2 ? PAD(date.getFullYear() % 100, 2) : String(date.getFullYear());
                break;
            case 'd':
                if (p.len >= 4) out += date.toLocaleDateString(undefined, { weekday: 'long' });
                else if (p.len === 3) out += date.toLocaleDateString(undefined, { weekday: 'short' });
                else out += PAD(date.getDate(), p.len);
                break;
            case 'm': {
                const prev = fields[idx - 1];
                const next = fields[idx + 1];
                const minutes = p.len <= 2 && (prev?.kind === 'h' || next?.kind === 's');
                if (minutes) out += PAD(date.getMinutes(), p.len);
                else if (p.len >= 4) out += date.toLocaleDateString(undefined, { month: 'long' });
                else if (p.len === 3) out += date.toLocaleDateString(undefined, { month: 'short' });
                else out += PAD(date.getMonth() + 1, p.len);
                break;
            }
            case 'h': {
                const h = date.getHours();
                out += PAD(twelve ? h % 12 || 12 : h, Math.min(p.len, 2));
                break;
            }
            case 's':
                out += PAD(date.getSeconds(), Math.min(p.len, 2));
                break;
            case 'ampm': {
                const pm = date.getHours() >= 12;
                const long = p.text.length > 3;
                const word = long ? (pm ? 'PM' : 'AM') : pm ? 'P' : 'A';
                out += p.text[0] === p.text[0].toLowerCase() ? word.toLowerCase() : word;
                break;
            }
        }
    }
    return out;
}
