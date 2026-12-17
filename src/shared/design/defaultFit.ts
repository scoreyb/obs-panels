import type { BgType } from './BgType';
import type { Fit } from './Fit';

/** How an image or custom SVG fills the box when nothing says otherwise. */
export const defaultFit = (type: BgType): Fit => (type === 'image' || type === 'gif' ? 'cover' : 'stretch');
