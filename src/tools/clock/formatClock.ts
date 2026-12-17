const pad = (n: number) => String(n).padStart(2, '0');

export function formatClock(date: Date, format: string, seconds: boolean): string {
    const h = date.getHours();
    const tail = seconds ? ':' + pad(date.getSeconds()) : '';
    if (format === '12h') return `${h % 12 || 12}:${pad(date.getMinutes())}${tail} ${h < 12 ? 'AM' : 'PM'}`;
    return `${pad(h)}:${pad(date.getMinutes())}${tail}`;
}
