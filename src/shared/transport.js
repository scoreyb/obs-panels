// Message transport between the config dock and the view.
//
// OBS runs docks and browser sources in separate browser contexts, and BroadcastChannel between
// them has been unreliable across OBS/CEF versions. Every message is therefore sent over two
// independent channels (BroadcastChannel and a localStorage "mailbox" which fires `storage`
// events in the other document). The receiver de-duplicates by message id and reports which
// channel(s) delivered, so the dock can show the user what actually works.

const CHANNEL = 'obs-panels-v1';
const MAILBOX = 'obsPanels.mailbox.v1';

export function createTransport(role, onMessage) {
    let bc = null;
    try {
        bc = new BroadcastChannel(CHANNEL);
    } catch (e) {
        bc = null;
    }

    const seen = [];
    function receive(msg, via) {
        if (!msg || typeof msg !== 'object' || msg.from === role || typeof msg.id !== 'string') return;
        if (seen.includes(msg.id)) {
            onMessage(msg, via, true);
            return;
        }
        seen.push(msg.id);
        if (seen.length > 100) seen.shift();
        onMessage(msg, via, false);
    }

    if (bc) bc.onmessage = (e) => receive(e.data, 'broadcast');

    window.addEventListener('storage', (e) => {
        if (e.key !== MAILBOX || !e.newValue) return;
        try {
            receive(JSON.parse(e.newValue), 'storage');
        } catch (err) {
            /* ignore malformed */
        }
    });

    function send(type, payload = {}) {
        const msg = { id: role + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), from: role, type, ...payload };
        if (bc) {
            try {
                bc.postMessage(msg);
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

    return { send, close: () => bc && bc.close() };
}
