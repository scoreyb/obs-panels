/** Seconds as short text that parseDuration() reads back: 0s, 45s, 10m, 1m30s, 1h30m. */
export function formatDuration(seconds: number): string {
    const t = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
    const h = Math.floor(t / 3600);
    const m = Math.floor(t / 60) % 60;
    const s = t % 60;
    return [h && h + 'h', m && m + 'm', (s || !t) && s + 's'].filter(Boolean).join('');
}
