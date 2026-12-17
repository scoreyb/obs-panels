const pad = (n: number) => String(n).padStart(2, '0');

/** A whole number of seconds, rounded up so a countdown only shows 0 once it is over. */
const wholeSeconds = (v: number) => Math.max(0, Math.ceil(v - 1e-9));

export function formatDurationValue(seconds: number, format: string): string {
    const t = wholeSeconds(seconds);
    const m = Math.floor(t / 60);
    switch (format) {
        case 'mm:ss':
            return `${pad(m)}:${pad(t % 60)}`;
        case 'hh:mm:ss':
            return `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`;
        case 'm':
            return String(Math.ceil(t / 60));
        case 's':
            return String(t);
        default: // 'time': mm:ss, with hours once there are any
            return t >= 3600 ? `${Math.floor(t / 3600)}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}` : `${pad(m)}:${pad(t % 60)}`;
    }
}
