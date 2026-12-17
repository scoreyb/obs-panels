/** The non-blank lines of a text box. */
export function splitLines(text: string): string[] {
    return text.split('\n').filter((l) => l.trim() !== '');
}
