import type { CSSProperties } from 'vue';
import { FONTS } from '../shared/design/FONTS';
import type { DesignType } from '../shared/design/DesignType';

/** Inline style of subtitles, body text, lists and ticker items. */
export function subtitleStyle(T: DesignType): CSSProperties {
    return {
        fontFamily: FONTS[T.bodyFont].stack,
        fontSize: `calc(${T.subtitleSize}px * var(--ts, 1))`,
        fontWeight: String(T.subtitleWeight),
        fontStyle: T.subtitleItalic ? 'italic' : 'normal',
        color: T.subtitleColour,
        letterSpacing: T.subtitleSpacing + 'em',
        textTransform: T.subtitleUppercase ? 'uppercase' : 'none',
    };
}
