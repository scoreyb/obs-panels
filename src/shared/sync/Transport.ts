// Message transport between the config dock and the view.
//
// OBS runs docks and browser sources in separate browser contexts, and BroadcastChannel between
// them has been unreliable across OBS/CEF versions. Every message is therefore sent over two
// independent channels (BroadcastChannel and a localStorage "mailbox" which fires `storage`
// events in the other document). The receiver de-duplicates by message id and reports which
// channel(s) delivered, so the dock can show the user what actually works.

import type { SyncMessage } from './SyncMessage';
import type { TransportHandler } from './TransportHandler';
import type { SyncRole } from './SyncRole';

const CHANNEL = 'obs-panels-v1';
const MAILBOX = 'obsPanels.mailbox.v1';

export class Transport {
    private bc: BroadcastChannel | null = null;
    private seen: string[] = [];

    constructor(private role: SyncRole, private onMessage: TransportHandler) {
        try {
            this.bc = new BroadcastChannel(CHANNEL);
        } catch (e) {
            this.bc = null;
        }
        if (this.bc) this.bc.onmessage = (e) => this.receive(e.data, 'broadcast');
        window.addEventListener('storage', (e) => {
            if (e.key !== MAILBOX || !e.newValue) return;
            try {
                this.receive(JSON.parse(e.newValue), 'storage');
            } catch (err) {
                /* ignore malformed */
            }
        });
    }

    private receive(msg: SyncMessage | null, via: 'broadcast' | 'storage') {
        if (!msg || typeof msg !== 'object' || msg.from === this.role || typeof msg.id !== 'string') return;
        if (this.seen.includes(msg.id)) {
            this.onMessage(msg, via, true);
            return;
        }
        this.seen.push(msg.id);
        if (this.seen.length > 100) this.seen.shift();
        this.onMessage(msg, via, false);
    }

    send(type: string, payload: Record<string, unknown> = {}): SyncMessage {
        const msg: SyncMessage = { id: this.role + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), from: this.role, type, ...payload };
        if (this.bc) {
            try {
                this.bc.postMessage(msg);
            } catch (e) {
                /* ignore */
            }
        }
        try {
            // the storage event fires on set; remove straight away so the (possibly large) message
            // does not keep occupying the storage quota
            localStorage.setItem(MAILBOX, JSON.stringify(msg));
            localStorage.removeItem(MAILBOX);
        } catch (e) {
            /* ignore (quota) */
        }
        return msg;
    }

    close() {
        if (this.bc) this.bc.close();
    }
}
