/** One message between the dock/editor and the view: { id, from, type, ...payload }. */
export interface SyncMessage {
    id: string;
    from: string;
    type: string;
    [key: string]: unknown;
}
