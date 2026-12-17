import { imageOr } from '../design/imageOr';
import { sanitizeParamValues } from '../params/sanitizeParamValues';
import { num } from '../validate/num';
import type { PanelContent } from './PanelContent';

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v: unknown, max: number, len: number): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, max).map((x) => x.slice(0, len)) : []);

export function normalizeContent(raw?: unknown): PanelContent {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    return {
        title: text(r.title, 500),
        subtitle: text(r.subtitle, 500),
        body: text(r.body, 5000),
        items: list(r.items, 100, 500),
        tickerItems: list(r.tickerItems, 100, 500),
        label: text(r.label, 100),
        logo: imageOr(r.logo),
        image: imageOr(r.image),
        imageWidth: num(r.imageWidth, 400, 10, 1920),
        params: sanitizeParamValues(r.params),
    };
}
