import type { AppState } from '../model/AppState';

export interface StoreHandlers {
    /** origin: 'local' | 'remote' | 'init' */
    onState(state: AppState, origin: 'local' | 'remote' | 'init'): void;
    /** commands such as reload */
    onCommand?(name: string, payload?: unknown): void;
    /** persistence problems */
    onError?(message: string): void;
}
