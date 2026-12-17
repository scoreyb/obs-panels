import type { InjectionKey, Ref } from 'vue';

/** The width of the frame the panels sit in, in design px: 1920 or more (the view's frame fills a browser source wider than 16:9). */
export const FrameWidthKey: InjectionKey<Ref<number>> = Symbol('frameWidth');
