import type { InjectionKey } from 'vue';
import type { PanelContext } from './PanelContext';

export const PanelContextKey: InjectionKey<PanelContext> = Symbol('panelContext');
