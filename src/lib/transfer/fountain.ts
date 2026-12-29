// Fountain code for a one-way channel. The camera misses frames and cannot ask
// for them again, so after sending each block once the sender keeps producing
// XORs of pseudorandom block sets. Any new frame makes up for any missed one:
// the receiver needs barely more frames than there are blocks.

/** Which blocks are XORed into frame `seq`, as a bit set. Both sides derive it. */
function blockSet(seq: number, count: number): Uint32Array {
  const bits = new Uint32Array(Math.ceil(count / 32));
  if (seq < count) {
    bits[seq >>> 5] = 1 << (seq & 31);
    return bits;
  }
  // mulberry32, seeded with the frame number
  let state = Math.imul(seq, 0x9e3779b1);
  for (let word = 0; word < bits.length; word++) {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    bits[word] = (t ^ (t >>> 14)) >>> 0;
  }
  if (count % 32) bits[bits.length - 1] &= (1 << count % 32) - 1;
  return bits;
}

const has = (bits: Uint32Array, index: number) => ((bits[index >>> 5] >>> (index & 31)) & 1) === 1;

function xorInto<T extends Uint8Array | Uint32Array>(target: T, source: T): void {
  for (let i = 0; i < target.length; i++) target[i] ^= source[i];
}

/** The contents of frame `seq`. `data` is treated as padded with zeros. */
export function encodeBlock(data: Uint8Array, blockSize: number, seq: number): Uint8Array {
  const count = Math.ceil(data.length / blockSize);
  const set = blockSet(seq, count);
  const out = new Uint8Array(blockSize);
  for (let index = 0; index < count; index++) {
    if (has(set, index)) xorInto(out, padded(data, index, blockSize));
  }
  return out;
}

function padded(data: Uint8Array, index: number, blockSize: number): Uint8Array {
  const block = new Uint8Array(blockSize);
  block.set(data.subarray(index * blockSize, (index + 1) * blockSize));
  return block;
}

interface Row {
  set: Uint32Array;
  block: Uint8Array;
}

/** Collects frames in any order and solves for the original data. */
export class FountainDecoder {
  /** Row whose lowest block is the key; every row is reduced by those before it. */
  private rows = new Map<number, Row>();
  readonly count: number;

  constructor(private length: number, private blockSize: number) {
    this.count = Math.ceil(length / blockSize);
  }

  /** Share of the data received, 0 to 1. */
  get progress(): number {
    return this.rows.size / this.count;
  }

  add(seq: number, received: Uint8Array): void {
    const set = blockSet(seq, this.count);
    const block = new Uint8Array(received);
    for (let index = 0; index < this.count; index++) {
      if (!has(set, index)) continue;
      const row = this.rows.get(index);
      if (!row) {
        this.rows.set(index, { set, block });
        return;
      }
      xorInto(set, row.set);
      xorInto(block, row.block);
    }
    // Nothing left: this frame held nothing new
  }

  /** The data, or null while frames are still missing. */
  result(): Uint8Array | null {
    if (this.rows.size < this.count) return null;
    const out = new Uint8Array(this.count * this.blockSize);
    for (let index = this.count - 1; index >= 0; index--) {
      const { set, block } = this.rows.get(index)!;
      const solved = new Uint8Array(block);
      for (let other = index + 1; other < this.count; other++) {
        if (has(set, other)) xorInto(solved, out.subarray(other * this.blockSize, (other + 1) * this.blockSize));
      }
      out.set(solved, index * this.blockSize);
    }
    return out.slice(0, this.length);
  }
}
