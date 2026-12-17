/** One cell of a sliced SVG: where it goes in the box and which part of the source viewBox it shows. */
export interface SliceCell {
    col: number;
    row: number;
    x: number;
    y: number;
    width: number;
    height: number;
    viewBox: [number, number, number, number];
}
