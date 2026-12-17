import type { BaseDesign } from './BaseDesign';

/** Defaults: the Classic look. Presets override what differs. */
export const BASE_DESIGN: BaseDesign = {
    presetId: null,
    layout: { kind: 'box', anchor: 'bottom-left', offsetX: 19, offsetY: -54, width: 'auto', height: 0, safeMargin: 5, align: 'left', valign: 'middle', paddingX: 72, paddingY: 40, overflow: 'auto', minScale: 0.6, scrollSpeed: 60, maxHeight: 0 },
    shape: { radius: 12, corners: null, border: { width: 20, colour: '#f5b947', sides: 'left' }, shadow: true, clip: 'none' },
    background: { type: 'solid', colour: '#ffffff', colour2: '#1e293b', opacity: 100, angle: 135, image: '', svg: '', scrim: false },
    type: {
        titleFont: 'grotesk', bodyFont: 'sans', titleSize: 80, subtitleSize: 46, titleColour: '#111318', subtitleColour: '#4b5160',
        titleWeight: 700, subtitleWeight: 400, letterSpacing: 0, subtitleSpacing: 0, uppercase: false, subtitleUppercase: false, titleItalic: false, subtitleItalic: false,
    },
    accent: '#f5b947',
    animation: { in: 'slide', out: 'mirror', duration: 600, easing: 'expo-out', stagger: 80, loop: false, tickerSpeed: 120 },
    params: [],
    tools: [],
    states: [],
};
