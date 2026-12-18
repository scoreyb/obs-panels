// The shared state document. Both the dock and the view hold a persisted copy; whichever has the
// highest revision wins. Starting either side triggers a handshake, so reloading the dock never
// wipes the view, and the view shows its last known panels even when the dock is closed.
//
// Forward compatibility: fields this build does not know are kept (see readState) and `schema` is
// never lowered, so an older tab that is still open cannot strip what a newer build added.

import type { AppState } from '../model/AppState';
import { STORAGE_KEY } from '../model/STORAGE_KEY';
import { emptyState } from '../model/emptyState';
import { nextRev } from '../model/nextRev';
import type { LinkInfo } from './LinkInfo';
import type { PhaseReport } from './PhaseReport';
import type { StoreHandlers } from './StoreHandlers';
import type { SyncRole } from './SyncRole';
import { Transport } from './Transport';
import { readState } from './readState';

export class StateStore {
    private current: AppState;
    private transport: Transport;
    readonly link: LinkInfo = { lastPong: 0, via: new Set() };

    constructor(private role: SyncRole, private handlers: StoreHandlers) {
        this.current = StateStore.load();
        this.transport = new Transport(role, (msg, via, dup) => this.onMessage(msg, via, dup));
    }

    private static load(): AppState {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? readState(JSON.parse(raw)) : emptyState();
        } catch (e) {
            console.warn('Stored panels were invalid, starting empty', e);
            return emptyState();
        }
    }

    get state(): AppState {
        return this.current;
    }

    private persist(): boolean {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.current));
            return true;
        } catch (e) {
            this.handlers.onError?.('Could not save: browser storage is full (try smaller images).');
            return false;
        }
    }

    private onMessage(msg: { type: string; [k: string]: unknown }, via: string, dup: boolean) {
        if (dup) {
            if (msg.type === 'pong') this.link.via.add(via);
            return;
        }
        switch (msg.type) {
            case 'hello':
            case 'state': {
                const incoming = readState(msg.state);
                if (incoming.rev > this.current.rev) {
                    // never write a lower schema than the one already read
                    incoming.schema = Math.max(incoming.schema, this.current.schema);
                    this.current = incoming;
                    this.persist();
                    this.handlers.onState(this.current, 'remote');
                } else if (incoming.rev < this.current.rev) {
                    this.transport.send('state', { state: this.current });
                } else if (msg.type === 'hello') {
                    this.transport.send('state', { state: this.current });
                }
                break;
            }
            case 'ping':
                // only the view answers: the dock uses pongs to tell whether a view is alive
                if (this.role === 'view') {
                    this.transport.send('pong', { via, to: msg.id });
                    this.handlers.onPing?.();
                }
                break;
            case 'ticker':
                if (Array.isArray(msg.entries) && typeof msg.panelId === 'string') this.handlers.onTicker?.(msg.panelId, msg.entries as { id: string; text: string }[]);
                break;
            case 'phases':
                if (msg.report && typeof msg.report === 'object') this.handlers.onPhases?.(msg.report as PhaseReport);
                break;
            case 'pong':
                this.link.lastPong = Date.now();
                this.link.via = new Set([via]);
                break;
            case 'command':
                this.handlers.onCommand?.(msg.name as string, msg.payload);
                break;
        }
    }

    /** Apply a mutation to a copy-on-write state, bump the revision, persist and broadcast. */
    update(mutator: (draft: AppState) => void, { silent = false }: { silent?: boolean } = {}) {
        const draft = structuredClone(this.current);
        mutator(draft);
        draft.rev = nextRev(this.current.rev);
        draft.schema = Math.max(Number.isInteger(draft.schema) ? draft.schema : 0, this.current.schema);
        this.current = draft;
        this.persist();
        this.transport.send('state', { state: this.current });
        if (!silent) this.handlers.onState(this.current, 'local');
    }

    start() {
        this.handlers.onState(this.current, 'init');
        this.transport.send('hello', { state: this.current });
    }

    /** tell the other pages which entries a ticker has on its track (not part of the state; not stored) */
    publishTicker(panelId: string, entries: { id: string; text: string }[]) {
        this.transport.send('ticker', { panelId, entries });
    }

    /** tell the other pages what each panel is doing on screen (not part of the state; not stored) */
    publishPhases(report: PhaseReport) {
        this.transport.send('phases', { report });
    }

    ping() {
        this.transport.send('ping');
    }

    command(name: string, payload?: unknown) {
        this.transport.send('command', { name, payload });
    }
}
