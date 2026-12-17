/** "top-left" -> "Top left", "center" -> "Centre". */
export function anchorLabel(anchor: string): string {
    return anchor === 'center' ? 'Centre' : anchor.replace('-', ' ').replace(/^./, (c) => c.toUpperCase());
}
