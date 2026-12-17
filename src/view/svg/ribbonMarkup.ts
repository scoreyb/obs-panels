import type { Design } from '../../shared/design/Design';

/** The built-in ribbon artwork in the design's colours. */
export function ribbonMarkup(d: Pick<Design, 'background' | 'accent'>): string {
    const o = d.background.opacity / 100;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 70"><path d="M0 0H270L300 46H0Z" fill="${d.background.colour}" fill-opacity="${o}"/><path d="M0 46H300L290 70H0Z" fill="${d.accent}"/><path d="M236 0H252L282 46H266Z" fill="#ffffff" opacity="0.2"/></svg>`;
}
