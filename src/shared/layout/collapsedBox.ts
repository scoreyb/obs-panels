import type { PanelBoxInFrame } from '../design/PanelBoxInFrame';
import type { AttachItem } from './AttachItem';

/** Where a hidden panel that hangs from nothing counts as being: a point on the edge of its box nearest its anchor. */
export function collapsedBox(item: AttachItem): PanelBoxInFrame {
    const x = item.zero.x + item.offset.x;
    const y = item.zero.y + item.offset.y;
    const a = item.anchor ?? 'bottom-left';
    const dy = a.startsWith('bottom') ? item.size.h : a.startsWith('top') ? 0 : item.size.h / 2;
    const dx = a.endsWith('right') ? item.size.w : a.endsWith('left') ? 0 : item.size.w / 2;
    return { x: x + dx, y: y + dy, w: 0, h: 0 };
}
