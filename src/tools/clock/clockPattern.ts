/** The date pattern for the clock's own time setting (12 or 24 hour, with or without seconds). */
export function clockPattern(format: string, seconds: boolean): string {
    const tail = seconds ? ':ss' : '';
    return format === '12h' ? `h:mm${tail} AM/PM` : `hh:mm${tail}`;
}
