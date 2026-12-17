// v2 -> v3 migration: panels saved by v2 of the app are mapped onto { content, design } in normalizePanel().

import { ANCHORS } from '../design/ANCHORS';
import { FRAME } from '../design/FRAME';

type Loose = Record<string, any>;

const obj = (v: unknown): Loose => (v && typeof v === 'object' ? (v as Loose) : {});
const n = (v: unknown, def: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : def);
const OLD_ANIM = ['slide', 'fade', 'zoom', 'none'];

/** Map a v2 panel onto { content, design }. Everything is expressed in the same px as before (1920 wide). */
export function migrateV2(raw: Loose): Loose {
    const kind = ['lower-third', 'text', 'bullets', 'image'].includes(raw.kind) ? raw.kind : 'lower-third';
    const c = obj(raw.content);
    const title = obj(c.title), subtitle = obj(c.subtitle), body = obj(c.body), lst = obj(c.list), image = obj(c.image), logo = obj(c.logo), divider = obj(c.divider);
    const style = obj(raw.style), border = obj(style.border), margins = obj(raw.margins), layout = obj(raw.layout), anim = obj(raw.animation);

    const content = {
        title: kind === 'image' || title.display === false ? '' : title.text,
        subtitle: kind === 'lower-third' && subtitle.display !== false ? subtitle.text : '',
        body: kind === 'text' ? body.text : '',
        items: kind === 'bullets' ? lst.items : [],
        logo: kind === 'lower-third' && logo.display ? logo.source : '',
        image: kind === 'image' ? image.source : '',
        imageWidth: image.width,
    };

    const anchor: string = (ANCHORS as readonly string[]).includes(raw.position) ? raw.position : 'bottom-left';
    const left = n(margins.left, 50), right = n(margins.right, 50), top = n(margins.top, 0), bottom = n(margins.bottom, 50);
    const centred = anchor === 'center';
    const offsetX = centred || anchor.endsWith('center') ? 0 : anchor.endsWith('left') ? left : -right;
    const offsetY = centred || anchor.startsWith('middle') ? 0 : anchor.startsWith('top') ? top : -bottom;

    let width: string | number = 'auto';
    if (layout.width === 'wide') width = Math.min(100, Math.max(5, ((FRAME.width - (centred ? 0 : left + right)) / FRAME.width) * 100));
    else if (layout.width === 'fixed') width = (n(layout.widthPx, 600) / FRAME.width) * 100;

    const weight = n(border.weight, 0);
    const hasDivider = kind === 'lower-third' && divider.display === true;
    let shapeBorder: Loose = { width: 0, colour: '#00ff00', sides: 'none' };
    if (weight > 0) shapeBorder = { width: weight, colour: border.colour, sides: 'all' };
    else if (hasDivider) shapeBorder = { width: 5, colour: divider.background, sides: 'left' };

    const bodyLike = kind === 'text' ? body : lst;
    const design = {
        layout: { kind: 'box', anchor, offsetX, offsetY, width, height: 0, safeMargin: 0, align: 'left', paddingX: n(style.padding, 12), paddingY: n(style.padding, 12), overflow: 'auto', minScale: 0.6, scrollSpeed: 60, maxHeight: 0 },
        shape: { radius: n(style.radius, 0), corners: null, border: shapeBorder, shadow: kind !== 'image', clip: 'none' },
        background: { type: 'solid', colour: kind === 'image' ? '#000000' : style.background, opacity: kind === 'image' ? 0 : style.opacity },
        type: {
            titleFont: 'sans', bodyFont: 'sans',
            titleSize: n(title.size, 48), titleColour: title.colour,
            subtitleSize: kind === 'lower-third' ? n(subtitle.size, 24) : n(bodyLike.size, 28),
            subtitleColour: kind === 'lower-third' ? subtitle.colour : bodyLike.colour,
            titleWeight: 700,
        },
        accent: hasDivider ? divider.background : border.colour,
        animation: {
            in: OLD_ANIM.includes(anim.in) ? anim.in : 'slide',
            out: OLD_ANIM.includes(anim.out) ? (anim.out === anim.in ? 'mirror' : anim.out) : 'mirror',
            duration: n(anim.duration, 500),
            easing: 'ease',
            stagger: 0,
        },
    };
    return { id: raw.id, display: raw.display, autoHide: raw.autoHide, content, design };
}
