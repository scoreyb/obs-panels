let counter = 0;

/** A page-unique number, used to keep ids of repeated SVG artwork apart. */
export const nextUid = (): number => ++counter;
