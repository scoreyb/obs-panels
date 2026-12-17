import type { TextKeys } from './TextKeys';

export const TEXT_KEYS: Record<'title' | 'subtitle', TextKeys> = {
    title: { font: 'titleFont', size: 'titleSize', colour: 'titleColour', weight: 'titleWeight', italic: 'titleItalic', upper: 'uppercase', max: 300 },
    subtitle: { font: 'bodyFont', size: 'subtitleSize', colour: 'subtitleColour', weight: 'subtitleWeight', italic: 'subtitleItalic', upper: 'subtitleUppercase', max: 200 },
};
