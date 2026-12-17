import type { InjectionKey } from 'vue';
import type { Dock } from './Dock';

export const DockKey: InjectionKey<Dock> = Symbol('dock');
