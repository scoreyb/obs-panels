import type { CSSProperties } from 'vue';
import { FONTS } from '../shared/design/FONTS';
import type { DesignType } from '../shared/design/DesignType';

/** Inline style of a title (also the ticker label and the badge's centre text). */
export function titleStyle(T: DesignType): CSSProperties {
    return {
        fontFamily: FONTS[T.titleFont].stack,
        fontSize: `calc(${T.titleSize}px * var(--ts, 1))`,
        fontWeight: String(T.titleWeight),
        fontStyle: T.titleItalic ? 'italic' : 'normal',
        color: T.titleColour,
        letterSpacing: T.letterSpacing + 'em',
        textTransform: T.uppercase ? 'uppercase' : 'none',
    };
}
