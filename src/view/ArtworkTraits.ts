/** Which kind of artwork a panel's design draws, which decides how its background and border are built. */
export interface ArtworkTraits {
    /** a custom SVG background with no built-in shape */
    customSvg: boolean;
    /** a built-in shape (ribbon, blob) drawn in SVG */
    shaped: boolean;
    /** drawn as artwork: no CSS border or background (and the shadow is a drop-shadow filter) */
    svgish: boolean;
    /** the layout fills the whole frame */
    full: boolean;
}
