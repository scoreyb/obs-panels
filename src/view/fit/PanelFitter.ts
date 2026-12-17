// Text fitting for box / full-frame panels: measures whether the text fits the panel and, depending on
// layout.overflow, shrinks it, clips it cleanly with an ellipsis, or scrolls it. Tickers and badges are exempt.
//
// One PanelFitter belongs to one slot element. The outcome is published on the panel element (data-overflow="true"
// when the text does not fit at its designed size, data-overflow-state = shrunk | clipped | scrolling, data-fit-scale)
// and as a `panelfit` event on the slot, so the editor and the dock can show a warning.

import type { Panel } from '../../shared/model/Panel';
import { resolveOverflow } from '../../shared/design/resolveOverflow';
import { sliceCaps } from '../../shared/slice/sliceCaps';
import { prefersReducedMotion } from '../prefersReducedMotion';
import type { FitResult } from './FitResult';
import type { OverflowMeasure } from './OverflowMeasure';
import { contentPad } from './contentPad';
import { sliceRegistry } from './sliceRegistry';

const px = (v: string) => parseFloat(v) || 0;
const PAUSE_MS = 1500;
const FADE = 28; // px of edge fade on scrolling text
const SCROLL_PROPS = ['display', '-webkit-box-orient', '-webkit-line-clamp', 'overflow', 'max-height', '--fl', '--fr', '--ft', '--fb'];

/** Set while the animations a fit started on a panel are running (so the next fit can cancel them). */
type FitHost = HTMLElement & { _fitAnims?: Animation[] };

const flatChildren = (content: Element): HTMLElement[] =>
    [...content.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? [...c.children] : [c])) as HTMLElement[];
const layersOf = (p: Element): HTMLElement[] => [...p.querySelectorAll<HTMLElement>(':scope > .content .text > .layer')];
const marginY = (e: Element) => {
    const cs = getComputedStyle(e);
    return px(cs.marginTop) + px(cs.marginBottom);
};

/**
 * Size a sliced background's caps for the panel's current box and keep the text out of them: the text padding is
 * the design's own padding plus the cap sizes. The box can depend on the text (it grows), so repeat until stable.
 */
function layoutSlice(p: HTMLElement): void {
    const s = sliceRegistry.get(p);
    if (!s || !s.nat || !s.bg) return;
    const content = p.querySelector<HTMLElement>(':scope > .content');
    let caps = null;
    let W = 0;
    let H = 0;
    for (let i = 0; i < 4; i++) {
        W = s.bg.offsetWidth;
        H = s.bg.offsetHeight;
        if (!W || !H) return;
        caps = sliceCaps(W, H, s.nat, s.pct, s.designH > 0 ? s.designH * 1.25 : Infinity);
        s.apply(caps, W, H);
        const pad = content && contentPad.get(content);
        if (content && pad) {
            const [t, r, b, l] = pad;
            content.style.padding = `${t + caps.t}px ${r + caps.r}px ${b + caps.b}px ${l + caps.l}px`;
        }
        if (Math.abs(s.bg.offsetWidth - W) < 0.5 && Math.abs(s.bg.offsetHeight - H) < 0.5) break;
    }
    if (caps) s.caps = { ...caps, W, H, Hs: s.designH > 0 ? Math.min(H, s.designH * 1.25) : H };
}

/** Measure a rendered panel (or its slot): does the content fit the box? null when there is nothing to measure. */
function measureOverflow(el: HTMLElement): OverflowMeasure | null {
    const p = el.classList.contains('panel') ? el : el.querySelector<HTMLElement>(':scope > .panel');
    const content = p && p.querySelector<HTMLElement>(':scope > .content');
    if (!p || !content || !p.offsetWidth) return null;
    layoutSlice(p);
    const cs = getComputedStyle(content);
    const row = cs.flexDirection === 'row';
    const kids = flatChildren(content);
    const logo = row ? content.querySelector<HTMLElement>(':scope > .logo') : null;
    const availH = content.clientHeight - px(cs.paddingTop) - px(cs.paddingBottom);
    const availW = content.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight) - (logo ? logo.offsetWidth + px(cs.columnGap) : 0);
    const heights = kids.map((k) => k.offsetHeight + marginY(k));
    const needH = row ? Math.max(0, ...heights) : heights.reduce((a, b) => a + b, 0);
    const needW = Math.max(0, ...layersOf(p).map((l) => (l.classList.contains('scroll-x') ? l.clientWidth : l.scrollWidth)));
    return { fits: needH <= availH + 1 && needW <= availW + 1, needH, availH, needW, availW };
}

function lineHeight(layer: HTMLElement): number {
    const cs = getComputedStyle(layer);
    const lh = parseFloat(cs.lineHeight);
    return Number.isFinite(lh) && lh > 0 ? lh : px(cs.fontSize) * 1.2;
}

/** Undo everything a previous fit did to the panel's DOM. */
function reset(p: FitHost): void {
    (p._fitAnims || []).forEach((a) => a.cancel());
    p._fitAnims = [];
    p.classList.remove('wrap', 'single', 'clamped');
    const text = p.querySelector<HTMLElement>(':scope > .content .text');
    if (text) text.style.removeProperty('--ts');
    for (const layer of layersOf(p)) {
        const inner = layer.querySelector(':scope > .scroll-inner');
        if (inner) {
            layer.append(...inner.childNodes);
            inner.remove();
        }
        layer.classList.remove('scroll-x', 'scroll-y');
        layer.hidden = false;
        SCROLL_PROPS.forEach((k) => layer.style.removeProperty(k));
    }
}

function setClamp(layer: HTMLElement, lines: number): void {
    const lh = lineHeight(layer);
    layer.style.setProperty('display', '-webkit-box');
    layer.style.setProperty('-webkit-box-orient', 'vertical');
    layer.style.setProperty('-webkit-line-clamp', String(lines));
    layer.style.setProperty('overflow', 'hidden');
    layer.style.setProperty('max-height', Math.ceil(lines * lh) + 'px');
}

/** Cut the text cleanly: the layer that crosses the bottom gets a line clamp (ellipsis), later layers are hidden. */
function clamp(p: HTMLElement): void {
    p.classList.add('clamped');
    const m = measureOverflow(p);
    if (!m) return;
    const layers = layersOf(p);
    const content = p.querySelector(':scope > .content') as HTMLElement;
    const row = getComputedStyle(content).flexDirection === 'row';
    const extra = row ? 0 : flatChildren(content).filter((k) => !k.classList.contains('text') && !layers.includes(k)).reduce((s, k) => s + k.offsetHeight + marginY(k), 0);
    const avail = m.availH - extra;
    let used = 0;
    let cut = false;
    layers.forEach((layer, i) => {
        if (cut) {
            layer.hidden = true;
            return;
        }
        const mt = px(getComputedStyle(layer).marginTop);
        const h = layer.offsetHeight;
        if (used + mt + h <= avail + 1) {
            used += mt + h;
            return;
        }
        const lh = lineHeight(layer);
        const lines = Math.floor((avail - used - mt + 1) / lh);
        if (lines >= 1 || i === 0) setClamp(layer, Math.max(1, lines));
        else layer.hidden = true;
        cut = true;
    });
}

function shrink(p: HTMLElement, minScale: number): { state: 'shrunk' | 'clipped'; scale: number } {
    const text = p.querySelector(':scope > .content .text') as HTMLElement;
    const set = (s: number) => text.style.setProperty('--ts', String(s));
    set(minScale);
    const floor = measureOverflow(p);
    if (!floor || !floor.fits) {
        clamp(p);
        return { state: 'clipped', scale: minScale };
    }
    let lo = minScale; // fits
    let hi = 1; // does not fit
    for (let i = 0; i < 9; i++) {
        const mid = (lo + hi) / 2;
        set(mid);
        const m = measureOverflow(p);
        if (m && m.fits) lo = mid;
        else hi = mid;
    }
    const scale = Math.floor(lo * 100) / 100;
    set(scale);
    return { state: 'shrunk', scale };
}

function wrapInner(layer: HTMLElement, cls: string): HTMLElement {
    const inner = document.createElement('div');
    inner.className = 'scroll-inner';
    inner.append(...layer.childNodes);
    layer.append(inner);
    layer.classList.add(cls);
    return inner;
}

/** Ping-pong with a pause at each end; the edge fades only appear on the side that has more text. */
function pingPong(p: FitHost, layer: HTMLElement, inner: HTMLElement, axis: 'x' | 'y', distance: number, speed: number, animate: boolean): void {
    const [a, b] = axis === 'x' ? ['--fl', '--fr'] : ['--ft', '--fb'];
    layer.style.setProperty(a, '0px');
    layer.style.setProperty(b, FADE + 'px');
    if (!animate) return;
    const move = (distance / speed) * 1000;
    const total = 2 * PAUSE_MS + 2 * move;
    const at = [0, PAUSE_MS / total, (PAUSE_MS + move) / total, (2 * PAUSE_MS + move) / total, 1];
    const tr = (v: number) => (axis === 'x' ? `translateX(${v}px)` : `translateY(${v}px)`);
    const ease = 'cubic-bezier(0.45, 0, 0.55, 1)';
    const opts = { duration: total, iterations: Infinity };
    const pos = [0, 0, -distance, -distance, 0];
    const fadeA = [0, 0, FADE, FADE, 0];
    const fadeB = [FADE, FADE, 0, 0, FADE];
    const frames = (f: (i: number) => Keyframe): Keyframe[] => at.map((offset, i) => ({ offset, ...f(i), easing: i === 1 || i === 3 ? ease : 'linear' }));
    (p._fitAnims as Animation[]).push(
        inner.animate(frames((i) => ({ transform: tr(pos[i]) })), opts),
        layer.animate(frames((i) => ({ [a]: fadeA[i] + 'px', [b]: fadeB[i] + 'px' })), opts),
    );
}

/** Scroll what does not fit: single lines sideways, tall body/list text upwards. Returns false if scrolling cannot solve it. */
function scrollFit(p: FitHost, speed: number, animate: boolean): boolean {
    p.classList.add('single');
    if (p.classList.contains('w-auto')) p.classList.add('wrap');
    const layers = layersOf(p);
    let any = false;
    for (const layer of layers.filter((l) => l.classList.contains('title') || l.classList.contains('subtitle'))) {
        const d = layer.scrollWidth - layer.clientWidth;
        if (d > 1) {
            const inner = wrapInner(layer, 'scroll-x');
            pingPong(p, layer, inner, 'x', Math.ceil(inner.offsetWidth - layer.clientWidth), speed, animate);
            any = true;
        }
    }
    let m = measureOverflow(p);
    if (m && !m.fits) {
        const content = p.querySelector(':scope > .content') as HTMLElement;
        const bodies = layers.filter((l) => l.classList.contains('body') || l.classList.contains('list'));
        const others = flatChildren(content).filter((k) => !bodies.includes(k) && !k.classList.contains('text')).reduce((s, k) => s + k.offsetHeight + marginY(k), 0)
            + layers.filter((l) => !bodies.includes(l)).reduce((s, l) => s + l.offsetHeight + marginY(l), 0);
        let remaining = m.availH - others;
        for (const layer of bodies) {
            const mt = px(getComputedStyle(layer).marginTop);
            const h = layer.offsetHeight;
            remaining -= mt;
            if (h <= remaining + 1) {
                remaining -= h;
                continue;
            }
            if (remaining < lineHeight(layer)) return false;
            layer.style.setProperty('overflow', 'hidden');
            layer.style.setProperty('max-height', Math.floor(remaining) + 'px');
            const inner = wrapInner(layer, 'scroll-y');
            pingPong(p, layer, inner, 'y', Math.ceil(inner.offsetHeight - layer.clientHeight), speed, animate);
            any = true;
            remaining = 0;
        }
        m = measureOverflow(p);
    }
    return any && !!m && m.fits;
}

// fonts change the text metrics, and reduced motion changes what "scroll" means
let queued = 0;
const live = new Set<PanelFitter>();
const schedule = () => {
    if (queued) return;
    queued = requestAnimationFrame(() => {
        queued = 0;
        for (const f of live) {
            if (!f.root.isConnected) live.delete(f);
            else if (f.root.style.display !== 'none') f.fit();
        }
    });
};
if (typeof document !== 'undefined' && document.fonts) {
    document.fonts.addEventListener('loadingdone', schedule);
    document.fonts.ready.then(schedule);
}
if (typeof matchMedia === 'function') {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.addEventListener) mq.addEventListener('change', schedule);
}

export class PanelFitter {
    /** set when the panel must be measured again (it was rebuilt, or shown after being hidden) */
    needsFit = true;
    /** the last outcome */
    result: FitResult | null = null;
    /** false: no scrolling animation (a still preview) */
    scroll = true;

    constructor(readonly root: HTMLElement, private getPanel: () => Panel | null) {}

    /** The .panel element inside the slot. */
    private get panelEl(): HTMLElement | null {
        return this.root.querySelector<HTMLElement>(':scope > .panel');
    }

    /** Measure the panel: does the content fit the box? null when there is nothing to measure. */
    measure(): OverflowMeasure | null {
        return measureOverflow(this.root);
    }

    private publish(p: HTMLElement | null, result: FitResult): FitResult {
        if (p) {
            if (result.overflow) p.dataset.overflow = 'true';
            else delete p.dataset.overflow;
            p.dataset.overflowState = result.state;
            p.dataset.fitScale = String(result.scale);
        }
        this.result = result;
        this.root.dispatchEvent(new CustomEvent('panelfit', { detail: result }));
        return result;
    }

    /** Lay the text out inside the panel according to its overflow mode. Safe to call repeatedly. Null when it cannot be measured yet. */
    fit(): FitResult | null {
        const panel = this.getPanel();
        const p = this.panelEl;
        if (!panel) return null;
        live.add(this);
        const L = panel.design.layout;
        const result: FitResult = { overflow: false, cut: false, state: 'fits', scale: 1, mode: resolveOverflow(panel.design), requested: L.overflow };
        if (!p) return this.publish(p, result);
        reset(p);
        if ((L.kind !== 'box' && L.kind !== 'fullframe') || !p.querySelector(':scope > .content')) return this.publish(p, result);
        let m = measureOverflow(p);
        if (!m) return null; // not laid out (hidden): try again later
        if (m.fits) return this.publish(p, result);

        const wrapIfAuto = () => {
            if (L.width === 'auto' && m && !m.fits) {
                p.classList.add('wrap');
                m = measureOverflow(p);
            }
            return !!m && m.fits;
        };
        let mode = result.mode;
        if (mode === 'scroll' && prefersReducedMotion()) {
            mode = 'shrink';
            result.mode = 'shrink';
        }
        if (mode === 'grow') {
            // the height is a minimum, so only a width problem remains, or the box reached its maximum height
            if (wrapIfAuto()) return this.publish(p, result);
            if (m!.needH <= m!.availH + 1) {
                Object.assign(result, { overflow: true, cut: true, state: 'clipped' });
                return this.publish(p, result);
            }
            result.grewToMax = true;
            result.mode = mode = 'shrink';
        }
        if (mode === 'scroll') {
            if (scrollFit(p, L.scrollSpeed, this.scroll)) {
                Object.assign(result, { overflow: true, state: 'scrolling' });
                return this.publish(p, result);
            }
            reset(p);
            m = measureOverflow(p);
            result.mode = mode = 'shrink';
        }
        if (wrapIfAuto()) return this.publish(p, result);
        result.overflow = true;
        if (mode === 'clip') {
            clamp(p);
            result.state = 'clipped';
        } else Object.assign(result, shrink(p, L.minScale));
        result.cut = result.state === 'clipped';
        return this.publish(p, result);
    }

    /** Fit if the panel is waiting for it and can be measured (shown, connected and laid out). */
    ensureFit(): void {
        const root = this.root;
        if (!this.needsFit || !this.getPanel() || root.style.display === 'none' || !root.isConnected) return;
        if (this.fit()) this.needsFit = false;
    }

    /** Hidden panels are measured again when they are next shown. */
    markUnfitted(): void {
        this.needsFit = true;
        const p = this.panelEl as FitHost | null;
        if (p) (p._fitAnims || []).forEach((a) => a.cancel());
        if (p) p._fitAnims = [];
    }

    dispose(): void {
        live.delete(this);
    }
}
