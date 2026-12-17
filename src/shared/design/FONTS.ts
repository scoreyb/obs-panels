import type { FontId } from './FontId';

/** Font stacks. Web fonts are used when installed on the machine, otherwise the system fallbacks apply. */
export const FONTS: Record<FontId, { label: string; stack: string }> = {
    grotesk: { label: 'Grotesk', stack: "'Space Grotesk', 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif" },
    sans: { label: 'Sans', stack: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" },
    serif: { label: 'Serif', stack: "'Instrument Serif', Georgia, 'Times New Roman', serif" },
    condensed: { label: 'Condensed', stack: "'Bebas Neue', Impact, 'Arial Narrow', Haettenschweiler, sans-serif" },
    mono: { label: 'Mono', stack: "'JetBrains Mono', ui-monospace, 'SF Mono', Consolas, 'Liberation Mono', monospace" },
};
