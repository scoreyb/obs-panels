import { backgroundCss } from '../shared/model.js';

function el(tag, className, text) {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
}

function px(v) {
    return v === null || v === undefined ? '' : v + 'px';
}

/** Build the inner content of a panel using DOM APIs only (no HTML strings). */
function buildContent(panel) {
    const c = panel.content;
    const parts = [];
    switch (panel.kind) {
        case 'lower-third': {
            if (c.logo.display && c.logo.source) {
                const icon = el('div', 'icon');
                const img = el('img');
                img.src = c.logo.source;
                icon.append(img);
                parts.push(icon);
            }
            if (c.divider.display) {
                const d = el('div', 'divider');
                d.style.background = c.divider.background;
                parts.push(d);
            }
            const text = el('div', 'text');
            if (c.title.display) {
                const t = el('div', 'title', c.title.text);
                t.style.fontSize = c.title.size + 'px';
                t.style.color = c.title.colour;
                text.append(t);
            }
            if (c.subtitle.display) {
                const s = el('div', 'subtitle', c.subtitle.text);
                s.style.fontSize = c.subtitle.size + 'px';
                s.style.color = c.subtitle.colour;
                text.append(s);
            }
            parts.push(text);
            break;
        }
        case 'text':
        case 'bullets': {
            if (c.title.display) {
                const t = el('div', 'stack-title', c.title.text);
                t.style.fontSize = c.title.size + 'px';
                t.style.color = c.title.colour;
                parts.push(t);
            }
            if (panel.kind === 'text') {
                const b = el('div', 'body', c.body.text);
                b.style.fontSize = c.body.size + 'px';
                b.style.color = c.body.colour;
                parts.push(b);
            } else {
                const ul = el('ul', 'bullets');
                ul.style.fontSize = c.list.size + 'px';
                ul.style.color = c.list.colour;
                for (const item of c.list.items) ul.append(el('li', '', item));
                parts.push(ul);
            }
            break;
        }
        case 'image': {
            if (c.image.source) {
                const img = el('img', 'picture');
                img.src = c.image.source;
                img.style.width = c.image.width + 'px';
                parts.push(img);
            }
            break;
        }
    }
    return parts;
}

export function createPanelElement() {
    const root = el('div', 'panel');
    root.style.display = 'none';
    return root;
}

/** Apply layout, style and content to a panel's root element. */
export function applyPanel(root, panel, zIndex) {
    const m = panel.margins;
    const centered = panel.position === 'center';
    const s = panel.style;
    const spacing = (m.left || 0) + (m.right || 0);

    root.className = 'panel pos-' + panel.position + (panel.kind === 'text' || panel.kind === 'bullets' ? ' stack' : '');
    Object.assign(root.style, {
        top: centered ? '' : px(m.top),
        right: centered ? '' : px(m.right),
        bottom: centered ? '' : px(m.bottom),
        left: centered ? '' : px(m.left),
        background: panel.kind === 'image' ? 'transparent' : backgroundCss(s),
        boxShadow: panel.kind === 'image' ? 'none' : '',
        border: s.border.weight + 'px solid ' + s.border.colour,
        padding: s.padding + 'px',
        borderRadius: s.radius + 'px',
        zIndex: String(zIndex),
        width:
            panel.layout.width === 'wide' && !centered
                ? `calc(100% - ${spacing}px)`
                : panel.layout.width === 'fixed'
                  ? panel.layout.widthPx + 'px'
                  : 'fit-content',
    });

    // only rebuild content when it actually changed, to avoid flicker
    const sig = JSON.stringify([panel.kind, panel.content]);
    if (root._sig !== sig) {
        root._sig = sig;
        root.replaceChildren(...buildContent(panel));
    }
}

function offscreen(position) {
    if (position.endsWith('left')) return [-1, 0];
    if (position.endsWith('right')) return [1, 0];
    return [0, 1];
}

export function keyframes(type, position, entering) {
    const [dx, dy] = offscreen(position);
    let hidden;
    switch (type) {
        case 'slide':
            hidden = { transform: `translate(${dx * 110}%, ${dy * 40}px)`, opacity: 0 };
            break;
        case 'zoom':
            hidden = { transform: 'scale(0.8)', opacity: 0 };
            break;
        case 'fade':
            hidden = { opacity: 0 };
            break;
        default:
            return null;
    }
    const shown = { transform: 'none', opacity: 1 };
    // opacity from the stylesheet is 1; keep `transform` key present for smooth interpolation
    hidden.transform = hidden.transform || 'none';
    return entering ? [hidden, shown] : [shown, hidden];
}
