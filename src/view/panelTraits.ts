import type { Design } from '../shared/design/Design';
import type { ArtworkTraits } from './ArtworkTraits';

export function panelTraits(d: Pick<Design, 'layout' | 'shape' | 'background'>): ArtworkTraits {
    const { layout: L, shape: S, background: B } = d;
    const svgType = B.type === 'svg' || B.type === 'animated-svg';
    const customSvg = svgType && S.clip === 'none';
    const shaped = S.clip !== 'none' && svgType;
    return { customSvg, shaped, svgish: customSvg || shaped || L.kind === 'badge', full: L.kind === 'fullframe' };
}
