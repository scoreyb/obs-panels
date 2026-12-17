import { MAX_IMAGE_LENGTH } from './MAX_IMAGE_LENGTH';

/** Image sources: data URLs of images, http(s) URLs or relative paths. Never javascript: and friends. */
export function imageOr(v: unknown, def = ''): string {
    if (typeof v !== 'string') return def;
    const s = v.trim();
    if (s.length > MAX_IMAGE_LENGTH) return def;
    if (/^data:image\/[a-z0-9.+-]+[;,]/i.test(s) || /^https?:\/\//i.test(s) || /^(?![a-z][a-z0-9+.-]*:)[^\s]*$/i.test(s)) return s;
    return def;
}
