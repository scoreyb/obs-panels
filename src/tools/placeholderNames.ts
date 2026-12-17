import type { Design } from '../shared/design/Design';
import { placeholderList } from './placeholderList';

export const placeholderNames = (design: Pick<Design, 'params' | 'tools'> | null | undefined): string[] => placeholderList(design).map((p) => p.name);
