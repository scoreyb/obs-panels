// The shared state document. Both the dock and the view hold a persisted copy; whichever has the
// highest revision wins. Starting either side triggers a handshake, so reloading the dock never
// wipes the view, and the view shows its last known panels even when the dock is closed.

import { STORAGE_KEY, emptyState, normalizeState, nextRev } from './model.js';
import { createTransport } from './transport.js';

function load() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? normalizeState(JSON.parse(raw)) : emptyState();
    } catch (e) {
        console.warn('Stored panels were invalid, starting empty', e);
        return emptyState();
    }
}

/**
 * @param {'dock'|'view'} role
 * @param {object} handlers
 *   onState(state, origin)   origin: 'local' | 'remote' | 'init'
 *   onCommand(name, payload) commands such as reload
 *   onError(message)         persistence problems
 */
export function createStore(role, handlers) {
    let state = load();
    const linkInfo = { lastPong: 0, via: new Set() };

    function persist() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            return true;
        } catch (e) {
            handlers.onError && handlers.onError('Could not save: browser storage is full (try smaller images).');
            return false;
        }
    }

    const transport = createTransport(role, (msg, via, dup) => {
        if (dup) {
            if (msg.type === 'pong') linkInfo.via.add(via);
            return;
        }
        switch (msg.type) {
            case 'hello':
            case 'state': {
                const incoming = normalizeState(msg.state);
                if (incoming.rev > state.rev) {
                    state = incoming;
                    persist();
                    handlers.onState(state, 'remote');
                } else if (incoming.rev < state.rev) {
                    transport.send('state', { state });
                } else if (msg.type === 'hello') {
                    transport.send('state', { state });
                }
                break;
            }
            case 'ping':
                // only the view answers: the dock uses pongs to tell whether a view is alive
                if (role === 'view') transport.send('pong', { via, to: msg.id });
                break;
            case 'pong':
                linkInfo.lastPong = Date.now();
                linkInfo.via = new Set([via]);
                break;
            case 'command':
                handlers.onCommand && handlers.onCommand(msg.name, msg.payload);
                break;
        }
    });

    return {
        get state() {
            return state;
        },
        link: linkInfo,
        /** Apply a mutation to a copy-on-write state, bump the revision, persist and broadcast. */
        update(mutator, { silent = false } = {}) {
            const draft = structuredClone(state);
            mutator(draft);
            draft.rev = nextRev(state.rev);
            state = draft;
            persist();
            transport.send('state', { state });
            if (!silent) handlers.onState(state, 'local');
        },
        start() {
            handlers.onState(state, 'init');
            transport.send('hello', { state });
        },
        ping() {
            transport.send('ping');
        },
        command(name, payload) {
            transport.send('command', { name, payload });
        },
    };
}
