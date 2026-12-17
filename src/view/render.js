// Renders a panel (content + design) into the DOM and plays its in/out animations.
// Shared by the view (browser source) and the demo page. All user text goes in via textContent;
// the only markup that is ever imported is custom SVG, and only after sanitizeSvg().

import './panels.css';
import { FONTS, FRAME, effectiveMaxHeight, resolveOverflow, withAlpha } from '../shared/design.js';
import { ensureFit, markUnfitted } from './fit.js';
import { sanitizeSvg } from './sanitizeSvg.js';
import { hasTokens, renderTemplate } from '../shared/template.js';
import { createToolset } from '../tools/runtime.js';
import { prefixSvgIds, sliceCells, svgViewBox } from '../shared/slice.js';

export { measureOverflow, fitPanel } from './fit.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
}

function svgEl(tag, attrs = {}) {
    const e = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    return e;
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let idCounter = 0;

/** Scale the 1920x1080 stage element to fit a viewport. */
export function fitStage(stage, viewportWidth, viewportHeight) {
    const s = Math.min(viewportWidth / FRAME.width, viewportHeight / FRAME.height);
    stage.style.transform = `scale(${s})`;
    return s;
}

// ---- built-in SVG shapes ----

function svgRoot(viewBox) {
    return svgEl('svg', { viewBox, preserveAspectRatio: 'none', class: 'bg-svg', 'aria-hidden': 'true' });
}

// The ribbon's angled end and shine stripe are a fixed cap (the right 21% of the artwork).
const RIBBON_SLICE = { top: 0, right: (64 / 300) * 100, bottom: 0, left: 0 };
function ribbonMarkup(d) {
    const o = d.background.opacity / 100;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 70"><path d="M0 0H270L300 46H0Z" fill="${d.background.colour}" fill-opacity="${o}"/><path d="M0 46H300L290 70H0Z" fill="${d.accent}"/><path d="M236 0H252L282 46H266Z" fill="#ffffff" opacity="0.2"/></svg>`;
}

/**
 * 9-slice an SVG: up to nine nested <svg> cells, each showing its region of the source through its own viewBox.
 * The copies are inline DOM (not an <img>), so SMIL and the helper classes keep working; ids are re-prefixed per copy.
 * Cell positions are set by layoutSlice() (fit.js) once the box size is known.
 */
function buildSvgSlice(bg, markup, pct, p) {
    const first = sanitizeSvg(markup);
    if (!first) return;
    const src = new XMLSerializer().serializeToString(first);
    const vb = svgViewBox(src);
    const uid = ++idCounter;
    const root = svgEl('svg', { class: 'bg-svg', preserveAspectRatio: 'none', viewBox: '0 0 1 1', 'aria-hidden': 'true' });
    const cols = [pct.left > 0, true, pct.right > 0];
    const rows = [pct.top > 0, true, pct.bottom > 0];
    const cells = [];
    for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
            if (!cols[col] || !rows[row]) continue;
            const copy = sanitizeSvg(prefixSvgIds(src, `sl${uid}-${row}${col}-`));
            if (!copy) continue;
            const cell = svgEl('svg', { preserveAspectRatio: 'none' });
            cell.append(...copy.childNodes);
            root.append(cell);
            cells.push({ col, row, el: cell });
        }
    }
    bg.append(root);
    p._slice = {
        nat: { w: vb.w, h: vb.h },
        pct,
        bg,
        apply(caps, W, H) {
            root.setAttribute('viewBox', `0 0 ${W} ${H}`);
            for (const c of sliceCells(W, H, caps, vb, pct, 0.6)) {
                const e = cells.find((x) => x.col === c.col && x.row === c.row);
                if (!e) continue;
                e.el.setAttribute('x', c.x);
                e.el.setAttribute('y', c.y);
                e.el.setAttribute('width', c.width);
                e.el.setAttribute('height', c.height);
                e.el.setAttribute('viewBox', c.viewBox.join(' '));
            }
        },
    };
}

/** 9-slice an image or GIF with border-image (GIFs keep animating). The natural size is read once it loads. */
function buildImageSlice(bg, B, p, onSize) {
    const box = el('div', 'bg-slice');
    const { top, right, bottom, left } = B.slice;
    box.style.borderImageSource = `url("${B.image.replace(/"/g, '%22')}")`;
    box.style.borderImageSlice = `${top}% ${right}% ${bottom}% ${left}% fill`;
    box.style.opacity = String(B.opacity / 100);
    bg.append(box);
    const s = (p._slice = {
        nat: null,
        pct: B.slice,
        bg,
        apply(caps) {
            box.style.borderWidth = `${caps.t}px ${caps.r}px ${caps.b}px ${caps.l}px`;
        },
    });
    const probe = new Image();
    probe.onload = () => {
        s.nat = { w: probe.naturalWidth || 100, h: probe.naturalHeight || 100 };
        onSize();
    };
    probe.src = B.image;
}

function blobShape(d) {
    const svg = svgRoot('0 0 400 160');
    svg.append(svgEl('path', { class: 'blob-path', d: 'M30 25C100 0 320 5 365 35C405 65 385 125 320 140C240 155 90 152 40 128C0 105 -15 50 30 25Z', fill: d.background.colour, 'fill-opacity': d.background.opacity / 100 }));
    return svg;
}

function badgeSvg(d, B, template) {
    const id = 'ring' + ++idCounter;
    const svg = svgEl('svg', { viewBox: '0 0 100 100', class: 'badge-svg', 'aria-hidden': 'true' });
    const defs = svgEl('defs');
    defs.append(svgEl('path', { id, d: 'M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1 -76 0' }));
    const g = svgEl('g', { class: 'a-spin' });
    const ring = (label) => {
        const unit = (label || ' ').toUpperCase() + ' · ';
        return unit.repeat(Math.max(1, Math.round(236 / (unit.length * 7.2))));
    };
    const t = svgEl('text', { 'font-family': FONTS[d.type.bodyFont].stack, 'font-size': 8.4, 'font-weight': 500, fill: d.background.colour2, 'letter-spacing': 2 });
    const path = svgEl('textPath', { href: '#' + id, textLength: 236, lengthAdjust: 'spacing' });
    B.set(path, template, ring);
    t.append(path);
    g.append(t);
    svg.append(
        defs,
        svgEl('circle', { cx: 50, cy: 50, r: 48, fill: d.background.colour, 'fill-opacity': d.background.opacity / 100 }),
        g,
        svgEl('circle', { cx: 50, cy: 50, r: 27, fill: d.background.colour2 }),
    );
    return svg;
}

// ---- text bindings ----
// Panel text may hold {placeholders}. The binder resolves them while building and remembers every text node that
// has one, so values that change (a clock ticking) update those nodes in place with updateBindings().

/** What a text's width depends on once digits are told apart from nothing: digits are tabular, so only this changes the layout. */
const shapeOf = (text) => text.replace(/\d/g, '0');

function makeBinder(lookup) {
    return {
        list: [],
        /** A template as plain text (not tracked). */
        str: (template) => renderTemplate(template, lookup),
        /** Set a node's text from a template (textContent only) and track it when it has placeholders. `map` post-processes the text. */
        set(node, template, map = (t) => t) {
            node.textContent = map(renderTemplate(template, lookup));
            if (hasTokens(template)) this.list.push({ node, template, map, shape: shapeOf(node.textContent) });
            return node;
        },
    };
}

/**
 * Re-resolve every bound text node with a new lookup (name -> value, see renderTemplate). The box is measured again
 * only when the shape of some text changed (not when digits merely tick), so a running clock does not refit each second.
 */
export function updateBindings(root, lookup) {
    let changed = false;
    let reshaped = false;
    for (const b of root._bindings || []) {
        const text = b.map(renderTemplate(b.template, lookup));
        if (b.node.textContent === text) continue;
        b.node.textContent = text;
        changed = true;
        const shape = shapeOf(text);
        if (shape !== b.shape) {
            b.shape = shape;
            reshaped = true;
        }
    }
    if (reshaped) {
        root._needsFit = true;
        ensureFit(root);
    }
    return changed;
}

// ---- ticking ----
// One timer for every panel on the page whose design has tools that change with time. It runs only while one of
// them is on screen, and each tick updates their bound text in place.

const tickRoots = new Set();
let tickTimer = null;

function tick() {
    let visible = 0;
    for (const root of tickRoots) {
        if (!root.isConnected) tickRoots.delete(root);
        else if (root.style.display !== 'none') {
            visible++;
            updateBindings(root, root._toolset.lookup);
        }
    }
    if (!visible) stopTicker();
}
function stopTicker() {
    clearInterval(tickTimer);
    tickTimer = null;
}
function wake() {
    if (tickRoots.size && !tickTimer) tickTimer = setInterval(tick, 250);
}

// ---- building ----

function titleStyle(e, T) {
    Object.assign(e.style, {
        fontFamily: FONTS[T.titleFont].stack,
        fontSize: `calc(${T.titleSize}px * var(--ts, 1))`,
        fontWeight: String(T.titleWeight),
        fontStyle: T.titleItalic ? 'italic' : 'normal',
        color: T.titleColour,
        letterSpacing: T.letterSpacing + 'em',
        textTransform: T.uppercase ? 'uppercase' : 'none',
    });
}

function subtitleStyle(e, T) {
    Object.assign(e.style, {
        fontFamily: FONTS[T.bodyFont].stack,
        fontSize: `calc(${T.subtitleSize}px * var(--ts, 1))`,
        fontWeight: String(T.subtitleWeight),
        fontStyle: T.subtitleItalic ? 'italic' : 'normal',
        color: T.subtitleColour,
        letterSpacing: T.subtitleSpacing + 'em',
        textTransform: T.subtitleUppercase ? 'uppercase' : 'none',
    });
}

function layer(className, binder, template, style) {
    const e = el('div', 'layer ' + className);
    if (template !== undefined) binder.set(e, template);
    style(e);
    return e;
}

function buildText(panel, B) {
    const { type: T } = panel.design;
    const c = panel.content;
    const text = el('div', 'text');
    const layers = [];
    if (c.title) layers.push(layer('title', B, c.title, (e) => titleStyle(e, T)));
    if (c.subtitle) layers.push(layer('subtitle', B, c.subtitle, (e) => subtitleStyle(e, T)));
    if (c.body) layers.push(layer('body', B, c.body, (e) => subtitleStyle(e, T)));
    if (c.items.length) {
        const ul = layer('list', B, undefined, (e) => subtitleStyle(e, T));
        ul.className = 'layer list';
        const real = el('ul', 'list-inner');
        real.style.cssText = 'margin:0;padding:0 0 0 1.2em';
        for (const item of c.items) real.append(B.set(el('li'), item));
        ul.append(real);
        layers.push(ul);
    }
    text.append(...layers);
    return text;
}

function buildTicker(panel, p, B) {
    const d = panel.design;
    const { type: T, animation: A } = d;
    const c = panel.content;
    if (c.label) {
        const label = B.set(el('div', 'ticker-label'), c.label);
        titleStyle(label, T);
        label.style.background = d.accent;
        label.style.padding = `0 ${Math.round(T.titleSize * 0.7)}px`;
        p.append(label);
    }
    const scroll = el('div', 'ticker-scroll');
    const items = c.tickerItems.filter((t) => t.trim() !== '');
    const shown = items.map((t) => B.str(t));
    const size = T.subtitleSize;
    const gap = Math.round(size * 3);
    // estimate the width of one pass so that each half of the track is wider than the frame:
    // the track is two identical halves and scrolls by exactly one half, so the loop is seamless
    const estimate = shown.reduce((sum, t) => sum + t.length * size * 0.5 + gap, Math.round(size * 1.5)) || 1;
    const reps = Math.max(1, Math.ceil((FRAME.width + 400) / estimate));
    const track = el('div', 'ticker-track');
    for (let half = 0; half < 2; half++) {
        const group = el('div', 'ticker-group');
        if (half) group.setAttribute('aria-hidden', 'true');
        group.style.paddingLeft = Math.round(size * 1.5) + 'px';
        for (let r = 0; r < reps; r++) {
            for (const t of items) {
                const s = B.set(el('span', 'ticker-item'), t);
                subtitleStyle(s, T);
                s.style.marginRight = gap + 'px';
                group.append(s);
            }
        }
        track.append(group);
    }
    track.style.animationDuration = Math.max(2, (estimate * reps) / A.tickerSpeed) + 's';
    scroll.append(track);
    p.append(scroll);
}

function buildBadge(panel, p, B) {
    const d = panel.design;
    const c = panel.content;
    p.append(badgeSvg(d, B, c.label));
    const centre = el('div', 'badge-centre');
    if (c.logo) {
        const img = el('img');
        img.src = c.logo;
        img.alt = '';
        centre.append(img);
    } else if (c.title) {
        const t = B.set(el('div'), c.title);
        titleStyle(t, d.type);
        centre.append(t);
    }
    p.append(centre);
}

const FLEX = { left: 'flex-start', center: 'center', right: 'flex-end', top: 'flex-start', middle: 'center', bottom: 'flex-end' };

function anchorParts(anchor) {
    if (anchor === 'center') return ['middle', 'center'];
    const [v, h] = anchor.split('-');
    return [v, h];
}

function build(root, panel) {
    const T = makeBinder(root._toolset.lookup);
    root._bindings = T.list;
    const d = panel.design;
    const { layout: L, shape: S, background: B, animation: A } = d;
    const c = panel.content;
    const [row, col] = anchorParts(L.anchor);
    const full = L.kind === 'fullframe';
    const customSvg = (B.type === 'svg' || B.type === 'animated-svg') && S.clip === 'none';
    const shaped = S.clip !== 'none' && (B.type === 'svg' || B.type === 'animated-svg');
    const svgish = customSvg || shaped || L.kind === 'badge';

    // slot: the safe area the panel is anchored in
    const sx = full ? 0 : (FRAME.width * L.safeMargin) / 100;
    const sy = full ? 0 : (FRAME.height * L.safeMargin) / 100;
    root.className = 'slot';
    Object.assign(root.style, {
        left: sx + 'px',
        right: sx + 'px',
        top: sy + 'px',
        bottom: sy + 'px',
        justifyContent: FLEX[col],
        alignItems: FLEX[row],
    });

    const p = el('div', 'panel kind-' + L.kind);
    if (svgish) p.classList.add('svgish');
    if (shaped) p.classList.add('clip-' + S.clip);
    if (A.loop) p.classList.add('loop');
    if (L.width === 'auto') p.classList.add('w-auto');
    if (B.scrim) p.classList.add('scrim');
    if (c.logo && L.kind !== 'badge') p.classList.add('has-logo');

    const widthPx = L.width === 'auto' ? null : Math.round((FRAME.width * L.width) / 100);
    const px = (v) => v + 'px';
    // a fixed height is a minimum when the box may grow with its text
    const grows = L.kind === 'box' && L.height > 0 && resolveOverflow(d) === 'grow';
    Object.assign(p.style, {
        width: full ? '100%' : widthPx ? px(widthPx) : 'fit-content',
        height: full ? '100%' : L.height && !grows ? px(L.height) : L.kind === 'badge' && widthPx ? px(widthPx) : '',
        minHeight: grows ? px(L.height) : '',
        maxHeight: L.kind === 'box' && resolveOverflow(d) === 'grow' && Number.isFinite(effectiveMaxHeight(L)) ? px(effectiveMaxHeight(L)) : '',
        translate: `${L.offsetX}px ${L.offsetY}px`,
        textAlign: L.align,
        borderRadius: S.corners ? S.corners.map(px).join(' ') : px(S.radius),
    });

    // border (not for shapes: they have their own outline)
    if (S.border.width > 0 && S.border.sides !== 'none' && !svgish) {
        const b = `${S.border.width}px solid ${S.border.colour}`;
        if (S.border.sides === 'all') p.style.border = b;
        else if (S.border.sides === 'left') p.style.borderLeft = b;
        else if (S.border.sides === 'bottom') p.style.borderBottom = b;
    }
    if (S.shadow) {
        if (svgish) p.style.filter = 'drop-shadow(0 18px 24px rgba(0, 0, 0, 0.35))';
        else p.style.boxShadow = '0 18px 50px rgba(0, 0, 0, 0.4)';
    }

    // background
    const bg = el('div', 'bg');
    if (!svgish) {
        switch (B.type) {
            case 'gradient':
                p.style.background = `linear-gradient(${B.angle}deg, ${withAlpha(B.colour, B.opacity)}, ${withAlpha(B.colour2, B.opacity)})`;
                break;
            case 'glass':
                p.style.background = withAlpha(B.colour, B.opacity);
                p.style.backdropFilter = 'blur(40px) saturate(1.4)';
                break;
            case 'image':
            case 'gif':
                p.style.background = withAlpha(B.colour, B.opacity);
                bg.classList.add('clipped');
                if (B.image && B.fit === 'slice') {
                    buildImageSlice(bg, B, p, () => {
                        if (root._panel && root.contains(p)) {
                            root._needsFit = true;
                            ensureFit(root);
                        }
                    });
                } else if (B.image) {
                    const img = el('img', 'bg-img');
                    img.src = B.image;
                    img.alt = '';
                    img.draggable = false;
                    img.style.opacity = String(B.opacity / 100);
                    img.style.objectFit = { cover: 'cover', contain: 'contain', stretch: 'fill' }[B.fit] || 'cover';
                    bg.append(img);
                }
                break;
            default:
                p.style.background = withAlpha(B.colour, B.opacity);
        }
    } else if (shaped) {
        if (S.clip === 'ribbon') buildSvgSlice(bg, ribbonMarkup(d), RIBBON_SLICE, p);
        else bg.append(blobShape(d));
    } else if (customSvg && B.svg && B.fit === 'slice') {
        buildSvgSlice(bg, B.svg, B.slice, p);
    } else if (customSvg && B.svg) {
        const svg = sanitizeSvg(B.svg);
        if (svg) {
            svg.setAttribute('preserveAspectRatio', { stretch: 'none', contain: 'xMidYMid meet', cover: 'xMidYMid slice' }[B.fit] || 'none');
            svg.setAttribute('class', B.fit === 'cover' ? 'bg-svg bg-svg-crop' : 'bg-svg');
            svg.setAttribute('aria-hidden', 'true');
            bg.append(svg);
        }
    }
    if (B.scrim) {
        const sc = el('div', 'scrim');
        const dark = 'rgba(10, 12, 16, 0.88)';
        if (L.align === 'right') Object.assign(sc.style, { right: '0', width: '72%', background: `linear-gradient(270deg, ${dark}, rgba(10, 12, 16, 0))` });
        else if (L.align === 'center') Object.assign(sc.style, { left: '0', width: '100%', background: `linear-gradient(0deg, ${dark}, rgba(10, 12, 16, 0) 85%)` });
        else Object.assign(sc.style, { left: '0', width: '72%', background: `linear-gradient(90deg, ${dark}, rgba(10, 12, 16, 0))` });
        bg.append(sc);
    }
    if (p._slice) p._slice.designH = L.height;
    if (L.kind !== 'ticker' && L.kind !== 'badge') p.append(bg);

    if (L.kind === 'ticker') {
        buildTicker(panel, p, T);
    } else if (L.kind === 'badge') {
        buildBadge(panel, p, T);
    } else {
        const pad = (v, s) => px(v + s);
        const content = el('div', 'content');
        // base padding (top, right, bottom, left): a sliced background adds its cap sizes on top (see layoutSlice)
        const padY = L.paddingY + (full ? (FRAME.height * L.safeMargin) / 100 : 0);
        const padX = L.paddingX + (full ? (FRAME.width * L.safeMargin) / 100 : 0);
        content._pad = [padY, padX, padY, padX];
        Object.assign(content.style, {
            padding: `${px(padY)} ${px(padX)}`,
            alignItems: FLEX[L.align],
            justifyContent: L.valign === 'top' ? FLEX[L.valign] : 'safe ' + FLEX[L.valign],
        });
        const text = buildText(panel, T);
        text.style.alignItems = FLEX[L.align];
        if (c.logo) {
            const img = el('img', 'logo');
            img.src = c.logo;
            img.alt = '';
            content.append(img);
        }
        content.append(text);
        if (c.image) {
            const pic = el('img', 'layer picture');
            pic.src = c.image;
            pic.alt = '';
            pic.style.width = c.imageWidth + 'px';
            content.append(pic);
        }
        p.append(content);
    }

    root.replaceChildren(p);
}

/** Create the (hidden) container for one panel. */
export function createPanelElement() {
    const root = el('div', 'slot');
    root.style.display = 'none';
    return root;
}

/** Apply content and design to a panel's container. Only rebuilds when something changed. */
export function applyPanel(root, panel, zIndex, { scroll = true, tick: ticking = true } = {}) {
    const sig = JSON.stringify([panel.design, panel.content, panel.shownAt, panel.toolState]);
    root._panel = panel;
    root._scroll = scroll;
    if (root._sig !== sig) {
        root._sig = sig;
        // tools measure time from when the panel was shown; a panel never shown starts counting when first drawn
        root._firstSeen = root._firstSeen || Date.now();
        if (root._toolset) root._toolset.stop();
        root._toolset = createToolset(panel.design, panel, { shownAt: typeof panel.shownAt === 'number' ? panel.shownAt : root._firstSeen });
        root._toolset.start();
        build(root, panel);
        root._needsFit = true;
        tickRoots.delete(root);
        if (ticking && root._toolset.needsTick) tickRoots.add(root);
        wake();
    }
    root.style.zIndex = String(zIndex);
    ensureFit(root);
}

// ---- animation ----

function direction(anchor) {
    const [row, col] = anchorParts(anchor);
    if (col === 'left') return [-1, 0];
    if (col === 'right') return [1, 0];
    if (row === 'top') return [0, -1];
    return [0, 1];
}

/** Keyframes for an entrance (or, reversed, an exit). Returns null for 'none'. */
export function keyframes(type, anchor, entering, kind = 'box') {
    let [dx, dy] = direction(anchor);
    if (reducedMotion() && type !== 'none') type = 'fade';
    let frames;
    switch (type) {
        case 'slide':
            frames = kind === 'ticker' ? [{ transform: `translateY(${dy * 100 || 100}%)` }, { transform: 'none' }] : [{ transform: `translate(${dx * 140}px, ${dy * 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }];
            break;
        case 'wipe': {
            if (anchor === 'center') [dx, dy] = [-1, 0];
            const from = dx < 0 ? 'inset(0 100% 0 0)' : dx > 0 ? 'inset(0 0 0 100%)' : dy < 0 ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)';
            frames = [{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }];
            break;
        }
        case 'fade':
            frames = [{ opacity: 0 }, { opacity: 1 }];
            break;
        case 'pop':
            frames = [{ transform: 'scale(0.6)', opacity: 0, offset: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1, offset: 1 }];
            break;
        case 'zoom':
            frames = [{ transform: 'scale(0.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }];
            break;
        case 'rise':
            frames = [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }];
            break;
        default:
            return null;
    }
    if (entering) return frames;
    return frames.reverse().map((f) => (f.offset === undefined ? f : { ...f, offset: 1 - f.offset }));
}

const EASE = {
    'expo-out': ['cubic-bezier(0.16, 1, 0.3, 1)', 'cubic-bezier(0.7, 0, 0.84, 0)'],
    spring: ['cubic-bezier(0.34, 1.56, 0.64, 1)', 'cubic-bezier(0.36, 0, 0.66, -0.56)'],
    linear: ['linear', 'linear'],
    ease: ['ease-out', 'ease-in'],
};

function layerFrames(anchor) {
    const [dx, dy] = direction(anchor);
    if (reducedMotion()) return [{ opacity: 0 }, { opacity: 1 }];
    return [{ opacity: 0, transform: `translate(${dx * 40}px, ${dx === 0 ? dy * 24 : 0}px)` }, { opacity: 1, transform: 'none' }];
}

/**
 * Show or hide a panel with its designed animation. `animate=false` shows/hides immediately
 * (used for the very first state so a reload doesn't replay every entrance).
 */
export function playPanel(root, panel, entering, animate = true) {
    if (root._anims) root._anims.forEach((a) => a.cancel());
    root._anims = [];
    clearTimeout(root._timer);

    if (entering) {
        root.style.display = '';
        root._panel = panel;
        if (root._toolset && tickRoots.has(root)) {
            updateBindings(root, root._toolset.lookup);
            wake();
        }
        ensureFit(root);
    }
    const p = root.firstElementChild;
    const { layout: L, animation: A } = panel.design;
    const type = entering ? A.in : A.out === 'mirror' ? A.in : A.out;
    const frames = animate && p ? keyframes(type, L.anchor, entering, L.kind) : null;
    if (!frames || A.duration === 0) {
        if (!entering) {
            root.style.display = 'none';
            markUnfitted(root);
        }
        return;
    }

    const [easeIn, easeOut] = EASE[A.easing];
    const main = p.animate(frames, { duration: A.duration, easing: entering ? easeIn : easeOut, fill: entering ? 'backwards' : 'forwards' });
    root._anims.push(main);

    if (entering) {
        if (A.stagger > 0) {
            p.querySelectorAll('.layer').forEach((node, i) => {
                root._anims.push(node.animate(layerFrames(L.anchor), { duration: A.duration, delay: A.stagger * (i + 1), easing: easeIn, fill: 'backwards' }));
            });
        }
        return;
    }
    const finish = () => {
        if (root._anims.includes(main)) {
            root.style.display = 'none';
            markUnfitted(root);
            root._anims.forEach((a) => a.cancel());
            root._anims = [];
        }
    };
    main.onfinish = finish;
    // a page that isn't being painted never ticks its animations; don't leave the panel stuck
    root._timer = setTimeout(finish, A.duration + 150);
}

/** Immediately remove any running animation and timer (when a panel is deleted). */
export function disposePanel(root) {
    tickRoots.delete(root);
    if (root._toolset) root._toolset.stop();
    if (root._anims) root._anims.forEach((a) => a.cancel());
    clearTimeout(root._timer);
}
