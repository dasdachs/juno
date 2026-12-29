import { fromBase45, toBase45 } from './base45';
import { encodeBlock, FountainDecoder } from './fountain';

// One frame is the text of one QR code:
//   JUNO1: base45( transfer id 4 | data length 4 | frame number 4 | block )
// The prefix carries the format version and tells Juno's codes from others.
const PREFIX = 'JUNO1:';
const HEADER_SIZE = 12;
/** Fills a version 11 code: readable from a phone screen by a laptop camera. */
export const BLOCK_SIZE = 290;
/** About four minutes of codes. Larger vaults are better moved as a file. */
export const MAX_TRANSFER_SIZE = 512 * 1024;

export class TransferSender {
  private id = crypto.getRandomValues(new Uint8Array(4));

  constructor(private data: Uint8Array) {
    if (data.length === 0 || data.length > MAX_TRANSFER_SIZE) {
      throw new Error('There is too much data to send with codes. Use Export Data instead.');
    }
  }

  frame(seq: number): string {
    const bytes = new Uint8Array(HEADER_SIZE + BLOCK_SIZE);
    const view = new DataView(bytes.buffer);
    bytes.set(this.id);
    view.setUint32(4, this.data.length);
    view.setUint32(8, seq);
    bytes.set(encodeBlock(this.data, BLOCK_SIZE, seq), HEADER_SIZE);
    return PREFIX + toBase45(bytes);
  }
}

export class TransferReceiver {
  private key = '';
  private decoder: FountainDecoder | null = null;

  get progress(): number {
    return this.decoder?.progress ?? 0;
  }

  /**
   * Take in the text of a scanned code. Returns the data once complete.
   * Codes that are not Juno's are ignored; a new transfer replaces the old.
   */
  add(text: string): Uint8Array | null {
    if (!text.startsWith(PREFIX)) return null;
    const bytes = fromBase45(text.slice(PREFIX.length));
    if (bytes?.length !== HEADER_SIZE + BLOCK_SIZE) return null;

    const view = new DataView(bytes.buffer);
    const length = view.getUint32(4);
    if (length === 0 || length > MAX_TRANSFER_SIZE) return null;

    const key = `${view.getUint32(0)}:${length}`;
    if (!this.decoder || key !== this.key) {
      this.key = key;
      this.decoder = new FountainDecoder(length, BLOCK_SIZE);
    }
    this.decoder.add(view.getUint32(8), bytes.subarray(HEADER_SIZE));
    return this.decoder.result();
  }
}
