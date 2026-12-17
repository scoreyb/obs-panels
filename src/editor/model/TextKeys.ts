/** The design.type keys a text layer is styled with. */
export interface TextKeys {
    font: 'titleFont' | 'bodyFont';
    size: 'titleSize' | 'subtitleSize';
    colour: 'titleColour' | 'subtitleColour';
    weight: 'titleWeight' | 'subtitleWeight';
    italic: 'titleItalic' | 'subtitleItalic';
    upper: 'uppercase' | 'subtitleUppercase';
    /** the largest size the design accepts */
    max: number;
}
