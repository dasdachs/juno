import sodium from 'libsodium-wrappers-sumo';
import encodeQR from 'qr';
import decodeQR from 'qr/decode.js';
import { describe, expect, it, vi } from 'vitest';
import { BLOCK_SIZE, MAX_TRANSFER_SIZE, TransferReceiver, TransferSender } from './frames';

const sample = (length: number) => Uint8Array.from({ length }, (_, i) => (i * 31 + (i >> 8) * 7) & 0xff);

/** Show frames to a receiver that sees only those `seen` allows. */
function transfer(data: Uint8Array, seen: (seq: number) => boolean = () => true, from = 0) {
  const sender = new TransferSender(data);
  const receiver = new TransferReceiver();
  for (let seq = from; seq < from + 10_000; seq++) {
    if (!seen(seq)) continue;
    const frame = sender.frame(seq);
    // The camera reads the same code several times
    const result = receiver.add(frame) ?? receiver.add(frame);
    if (result) return { result, shown: seq - from + 1 };
  }
  throw new Error('never completed');
}

describe('QR transfer frames', () => {
  it.each([1, BLOCK_SIZE, 32 * BLOCK_SIZE + 1])('delivers %i bytes in one pass', (length) => {
    const { result, shown } = transfer(sample(length));
    expect(result).toEqual(sample(length));
    expect(shown).toBe(Math.ceil(length / BLOCK_SIZE));
  });

  it.each<[string, (seq: number) => boolean, number]>([
    ['every third frame is lost', (seq) => seq % 3 !== 0, 0],
    ['scanning starts late', () => true, 5_000],
  ])('recovers without a second pass when %s', (_case, seen, from) => {
    const data = sample(40_000);
    const { result, shown } = transfer(data, seen, from);
    expect(result).toEqual(data);
    expect(shown).toBeLessThan(Math.ceil(data.length / BLOCK_SIZE) * 1.8);
  });

  // Two app versions can only pair if they agree on every byte. If this fails,
  // the format changed: bump the JUNO1 prefix, then update the fingerprint.
  it('keeps the wire format', async () => {
    await sodium.ready;
    vi.spyOn(crypto, 'getRandomValues').mockImplementationOnce((id) => id);
    const sender = new TransferSender(sample(10 * BLOCK_SIZE));
    const frames = [0, 9, 25, 400].map((seq) => sender.frame(seq)).join();
    expect(sodium.crypto_generichash(16, frames, null, 'hex')).toBe('44443c5f88423bc53462cc5659b1345e');
  });

  it('refuses more data than it can send', () => {
    expect(() => new TransferSender(sample(MAX_TRANSFER_SIZE + 1))).toThrow(/Export Data/);
  });

  it('ignores foreign codes and starts over on a new transfer', () => {
    const receiver = new TransferReceiver();
    const old = new TransferSender(sample(3 * BLOCK_SIZE));
    for (const text of ['https://example.org/', 'JUNO1:ABC', 'JUNO2:' + old.frame(0).slice(6)]) {
      expect(receiver.add(text)).toBeNull();
    }
    expect(receiver.progress).toBe(0);
    receiver.add(old.frame(0));

    const next = new TransferSender(sample(2 * BLOCK_SIZE));
    expect(receiver.add(next.frame(0))).toBeNull();
    expect(receiver.add(next.frame(1))).toEqual(sample(2 * BLOCK_SIZE));
  });

  it('fits a version 11 code that a decoder reads back', () => {
    const text = new TransferSender(sample(5_000)).frame(3);
    const modules = encodeQR(text, 'raw', { ecc: 'low', border: 4 });
    expect(modules).toHaveLength(61 + 8);

    const size = modules.length * 4;
    const data = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let pixel = 0; pixel < size * size; pixel++) {
      if (modules[Math.floor(pixel / size / 4)][Math.floor((pixel % size) / 4)]) data.fill(0, pixel * 4, pixel * 4 + 3);
    }
    expect(decodeQR({ width: size, height: size, data })).toBe(text);
  });
});
