import type { DesignRef } from './DesignRef';

export const sameRef = (a: DesignRef | null | undefined, b: DesignRef | null | undefined): boolean => !!a && !!b && a.kind === b.kind && a.id === b.id;
