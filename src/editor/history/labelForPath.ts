const KNOWN: Record<string, string> = {
    'background.colour': 'Fill colour',
    'background.colour2': 'Second fill colour',
    'background.opacity': 'Fill opacity',
    'background.type': 'Background type',
    'background.image': 'Background image',
    'background.svg': 'Background SVG',
    accent: 'Accent colour',
    'shape.radius': 'Corner radius',
    'shape.shadow': 'Shadow',
    'layout.offsetX': 'Offset X',
    'layout.offsetY': 'Offset Y',
    'layout.attach.gap': 'Gap',
    'layout.attach.side': 'Attach side',
    'layout.attach.align': 'Attach alignment',
    'layout.safeMargin': 'Safe margin',
    'type.titleColour': 'Title colour',
    'type.subtitleColour': 'Subtitle colour',
    'type.titleSize': 'Title size',
    'type.subtitleSize': 'Subtitle size',
    'type.titleFont': 'Title font',
    'type.bodyFont': 'Body font',
    'animation.in': 'Entrance',
    'animation.out': 'Exit',
    'animation.duration': 'Animation time',
};

/** What a change to this dotted design path is called in "Undo: ...": a known name, else the last part of the path in words. */
export function labelForPath(path: string): string {
    if (KNOWN[path]) return KNOWN[path];
    const last = path.split('.').pop() ?? path;
    const words = last.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}
