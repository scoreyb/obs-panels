import type { SyncMessage } from './SyncMessage';

/** Called for every message that arrives; `duplicate` is true when another channel already delivered it. */
export type TransportHandler = (msg: SyncMessage, via: 'broadcast' | 'storage', duplicate: boolean) => void;
