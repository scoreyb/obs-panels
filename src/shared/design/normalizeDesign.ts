// The "design" half of a panel: everything about how it looks, as opposed to what it says.
// Pure functions, no DOM. normalizeDesign() fills defaults, validates enums and clamps numbers.

import { normalizeTools } from '../../tools/normalizeTools';
import { normalizeParams } from '../params/normalizeParams';
import { normalizeStates } from '../states/normalizeStates';
import { guardSvg } from '../svg/guardSvg';
import { bool } from '../validate/bool';
import { colourOr } from '../validate/colourOr';
import { isObj } from '../validate/isObj';
import { num } from '../validate/num';
import { normalizeAttach } from './normalizeAttach';
import { oneOf } from '../validate/oneOf';
import { ALIGNS } from './ALIGNS';
import { ANCHORS } from './ANCHORS';
import { ANIM_IN } from './ANIM_IN';
import { ANIM_OUT } from './ANIM_OUT';
import { BASE_DESIGN } from './BASE_DESIGN';
import { BG_TYPES } from './BG_TYPES';
import { BORDER_SIDES } from './BORDER_SIDES';
import { CLIPS } from './CLIPS';
import { DEFAULT_SLICE } from './DEFAULT_SLICE';
import type { Design } from './Design';
import type { DesignSlice } from './DesignSlice';
import { EASINGS } from './EASINGS';
import { FITS } from './FITS';
import { FONT_IDS } from './FONT_IDS';
import { LAYOUT_KINDS } from './LAYOUT_KINDS';
import { MAX_RADIUS } from './MAX_RADIUS';
import { OVERFLOWS } from './OVERFLOWS';
import { VALIGNS } from './VALIGNS';
import { defaultFit } from './defaultFit';
import { imageOr } from './imageOr';

function normalizeSlice(raw: unknown): DesignSlice {
    const s = isObj(raw) ? raw : {};
    const D = DEFAULT_SLICE;
    return { top: num(s.top, D.top, 0, 49), right: num(s.right, D.right, 0, 49), bottom: num(s.bottom, D.bottom, 0, 49), left: num(s.left, D.left, 0, 49) };
}

export function normalizeDesign(raw?: unknown): Design {
    const r = isObj(raw) ? raw : {};
    const B = BASE_DESIGN;
    const l = isObj(r.layout) ? r.layout : {};
    const s = isObj(r.shape) ? r.shape : {};
    const sb = isObj(s.border) ? s.border : {};
    const b = isObj(r.background) ? r.background : {};
    const t = isObj(r.type) ? r.type : {};
    const a = isObj(r.animation) ? r.animation : {};
    const params = normalizeParams(r.params);

    const corners = Array.isArray(s.corners) && s.corners.length === 4 && s.corners.every((x) => typeof x === 'number' && Number.isFinite(x)) ? s.corners.map((x) => num(x, 0, 0, MAX_RADIUS)) : null;
    const attach = normalizeAttach(l.attach);
    const bgType = oneOf(b.type, BG_TYPES, B.background.type);

    return {
        presetId: typeof r.presetId === 'string' && /^[a-z0-9-]{1,40}$/.test(r.presetId) ? r.presetId : null,
        layout: {
            kind: oneOf(l.kind, LAYOUT_KINDS, B.layout.kind),
            anchor: oneOf(l.anchor, ANCHORS, B.layout.anchor),
            offsetX: num(l.offsetX, B.layout.offsetX, -1920, 1920),
            offsetY: num(l.offsetY, B.layout.offsetY, -1080, 1080),
            width: l.width === 'auto' ? 'auto' : typeof l.width === 'number' && Number.isFinite(l.width) ? num(l.width, 30, 5, 100) : B.layout.width,
            height: num(l.height, B.layout.height, 0, 1080),
            safeMargin: num(l.safeMargin, B.layout.safeMargin, 0, 25),
            align: oneOf(l.align, ALIGNS, B.layout.align),
            valign: oneOf(l.valign, VALIGNS, B.layout.valign),
            paddingX: num(l.paddingX, B.layout.paddingX, 0, 400),
            paddingY: num(l.paddingY, B.layout.paddingY, 0, 400),
            overflow: oneOf(l.overflow, OVERFLOWS, B.layout.overflow),
            minScale: Math.round(num(l.minScale, B.layout.minScale, 0.4, 1) * 100) / 100,
            scrollSpeed: num(l.scrollSpeed, B.layout.scrollSpeed, 10, 300),
            maxHeight: num(l.maxHeight, B.layout.maxHeight, 0, 1080),
            ...(attach ? { attach } : {}),
        },
        shape: {
            radius: num(s.radius, B.shape.radius, 0, MAX_RADIUS),
            corners,
            border: {
                width: num(sb.width, B.shape.border.width, 0, 40),
                colour: colourOr(sb.colour, B.shape.border.colour),
                sides: oneOf(sb.sides, BORDER_SIDES, B.shape.border.sides),
            },
            shadow: bool(s.shadow, B.shape.shadow),
            clip: oneOf(s.clip, CLIPS, B.shape.clip),
        },
        background: {
            type: bgType,
            colour: colourOr(b.colour, B.background.colour),
            colour2: colourOr(b.colour2, B.background.colour2),
            opacity: num(b.opacity, B.background.opacity, 0, 100),
            angle: num(b.angle, B.background.angle, 0, 360),
            image: imageOr(b.image),
            svg: guardSvg(b.svg),
            scrim: bool(b.scrim, B.background.scrim),
            fit: oneOf(b.fit, FITS, defaultFit(bgType)),
            slice: normalizeSlice(b.slice),
        },
        type: {
            titleFont: oneOf(t.titleFont, FONT_IDS, B.type.titleFont),
            bodyFont: oneOf(t.bodyFont, FONT_IDS, B.type.bodyFont),
            titleSize: num(t.titleSize, B.type.titleSize, 8, 300),
            subtitleSize: num(t.subtitleSize, B.type.subtitleSize, 8, 200),
            titleColour: colourOr(t.titleColour, B.type.titleColour),
            subtitleColour: colourOr(t.subtitleColour, B.type.subtitleColour),
            titleWeight: num(t.titleWeight, B.type.titleWeight, 100, 900),
            subtitleWeight: num(t.subtitleWeight, B.type.subtitleWeight, 100, 900),
            letterSpacing: num(t.letterSpacing, B.type.letterSpacing, 0, 0.5),
            subtitleSpacing: num(t.subtitleSpacing, B.type.subtitleSpacing, 0, 0.5),
            uppercase: bool(t.uppercase, B.type.uppercase),
            subtitleUppercase: bool(t.subtitleUppercase, B.type.subtitleUppercase),
            titleItalic: bool(t.titleItalic, B.type.titleItalic),
            subtitleItalic: bool(t.subtitleItalic, B.type.subtitleItalic),
        },
        accent: colourOr(r.accent, B.accent),
        animation: {
            in: oneOf(a.in, ANIM_IN, B.animation.in),
            out: oneOf(a.out, ANIM_OUT, B.animation.out),
            duration: num(a.duration, B.animation.duration, 0, 5000),
            easing: oneOf(a.easing, EASINGS, B.animation.easing),
            stagger: num(a.stagger, B.animation.stagger, 0, 1000),
            loop: bool(a.loop, B.animation.loop),
            tickerSpeed: num(a.tickerSpeed, B.animation.tickerSpeed, 20, 600),
        },
        params,
        tools: normalizeTools(r.tools, params.map((p) => p.id)),
        states: normalizeStates(r.states),
    };
}
