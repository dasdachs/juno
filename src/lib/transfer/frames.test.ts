import { describe, it, expect } from 'vitest';
import encodeQR from 'qr';
import decodeQR from 'qr/decode.js';
import { fromBase45, toBase45 } from './base45';
import { BLOCK_SIZE, MAX_TRANSFER_SIZE, TransferReceiver, TransferSender } from './frames';

const sample = (length: number) => Uint8Array.from({ length }, (_, i) => (i * 31 + (i >> 8) * 7) & 0xff);

/** Repeatable stand-in for a camera that misses frames. */
function lossy(rate: number) {
  let state = 42;
  return () => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return state / 0x7fffffff < rate;
  };
}

/** Frames shown until the receiver has everything. */
function transfer(data: Uint8Array, { from = 0, missed = (): boolean => false } = {}) {
  const sender = new TransferSender(data);
  const receiver = new TransferReceiver();
  for (let shown = 1; shown < 10_000; shown++) {
    if (missed()) continue;
    const result = receiver.add(sender.frame(from + shown - 1));
    if (result) return { result, shown };
  }
  throw new Error('never completed');
}

describe('base45', () => {
  it('matches the RFC 9285 examples', () => {
    const text = new TextEncoder().encode('Hello!!');
    expect(toBase45(text)).toBe('%69 VD92EX0');
    expect(Array.from(fromBase45('QED8WEX0')!)).toEqual([...'ietf!'].map((c) => c.charCodeAt(0)));
  });

  it('refuses invalid text', () => {
    for (const text of ['GGW', '::', 'a00', '0000']) expect(fromBase45(text)).toBeNull();
  });
});

describe('QR transfer', () => {
  it.each([1, BLOCK_SIZE, BLOCK_SIZE + 1, 32 * BLOCK_SIZE, 40_000])('delivers %i bytes in one pass', (length) => {
    const data = sample(length);
    const { result, shown } = transfer(data);
    expect(result).toEqual(data);
    expect(shown).toBe(Math.ceil(length / BLOCK_SIZE));
  });

  it('makes up for a third of the frames being missed without a second pass', () => {
    const data = sample(40_000);
    const blocks = Math.ceil(data.length / BLOCK_SIZE);
    const { result, shown } = transfer(data, { missed: lossy(0.33) });
    expect(result).toEqual(data);
    expect(shown).toBeLessThan(blocks * 1.8);
  });

  it('works when scanning starts long after sending did', () => {
    const data = sample(20_000);
    const { result, shown } = transfer(data, { from: 5_000 });
    expect(result).toEqual(data);
    expect(shown).toBeLessThan(Math.ceil(data.length / BLOCK_SIZE) + 20);
  });

  it('handles the largest allowed transfer and refuses anything larger', () => {
    const data = sample(MAX_TRANSFER_SIZE);
    expect(transfer(data, { missed: lossy(0.1) }).result).toEqual(data);
    expect(() => new TransferSender(sample(MAX_TRANSFER_SIZE + 1))).toThrow(/Export Data/);
  });

  it('ignores codes that are not a Juno transfer', () => {
    const receiver = new TransferReceiver();
    for (const text of ['https://example.org/', 'JUNO1:', 'JUNO1:ABC', 'JUNO2:' + new TransferSender(sample(9)).frame(0).slice(6)]) {
      expect(receiver.add(text)).toBeNull();
    }
    expect(receiver.progress).toBe(0);
  });

  it('starts over when the other device starts a new transfer', () => {
    const receiver = new TransferReceiver();
    receiver.add(new TransferSender(sample(3 * BLOCK_SIZE)).frame(0));
    const data = sample(BLOCK_SIZE * 2);
    const second = new TransferSender(data);
    expect(receiver.add(second.frame(0))).toBeNull();
    expect(receiver.progress).toBe(0.5);
    expect(receiver.add(second.frame(1))).toEqual(data);
  });

  it('fits a version 11 code that a decoder reads back', () => {
    const text = new TransferSender(sample(5_000)).frame(3);
    const modules = encodeQR(text, 'raw', { ecc: 'low', border: 4 });
    expect(modules).toHaveLength(61 + 8);

    const scale = 4;
    const size = modules.length * scale;
    const data = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (modules[Math.floor(y / scale)][Math.floor(x / scale)]) data.fill(0, (y * size + x) * 4, (y * size + x) * 4 + 3);
      }
    }
    expect(decodeQR({ width: size, height: size, data })).toBe(text);
  });
});
