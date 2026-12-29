import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MAX_IMPORT_FILE_SIZE } from '../lib/payloadValidation';
import { SyncEngine } from '../lib/sync/SyncEngine';
import type { SyncAdapter, SyncResult } from '../lib/sync/types';
import { compress } from '../lib/transfer/compression';
import { TransferReceiver, type TransferSender } from '../lib/transfer/frames';
import type { CycleData, HealthRecord, UserProfile } from '../lib/types';
import {
  db, decryptCycleData, decryptRecord, encryptCycleData, encryptRecord, encryptUserProfile,
  sealBytesWithPassword, sealWithPassword, toCycleTombstone, toTombstone, utf8,
} from '../vault';
import { createServices } from './createServices';

const PASSWORD = 'violet harbor tractor mellow quartz';
const FILE_PW = 'backup passphrase 456';
const { vault, records, backup, transfer } = createServices();

const note = (id: string, content: string, updatedAt = 10): HealthRecord => ({
  id, type: 'note', createdAt: 1, updatedAt, data: { date: 1, content }, tags: [],
});
const cycle: CycleData = { id: 'cycle', cycleNumber: 1, startDate: new Date(2026, 0, 1).getTime() };
const user: UserProfile = { id: 'primary', weekStartsOn: 1, createdAt: 1, updatedAt: 2 };
const garbage = { id: 'garbage', nonce: 'AAAA', ciphertext: 'AAAA', version: 3 };
const empty = { records: [] as HealthRecord[], cycles: [] as CycleData[], profile: null };

const read = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsText(blob);
  });
const clear = () => Promise.all([db.records.clear(), db.cycles.clear(), db.userProfile.clear()]);
async function seed() {
  await db.records.put(encryptRecord(note('mine', 'PRIVATE-TEXT')));
  await db.cycles.put(encryptCycleData(cycle));
  await db.userProfile.put(encryptUserProfile(user));
}
const stored = async () => [await db.records.toArray(), await db.cycles.toArray(), await db.userProfile.toArray()];
const record = async (id: string) => decryptRecord((await db.records.get(id))!);
const cycleRow = async (id: string) => decryptCycleData((await db.cycles.get(id))!);
const makeBackup = async () => read((await backup.create(FILE_PW)).file);
const restore = async (file: string, strategy: 'merge' | 'replace') =>
  backup.restore(await backup.open(file, FILE_PW), strategy);

/** A correctly passworded file with arbitrary contents. */
async function forged(payload: unknown) {
  const sealed = await sealWithPassword(JSON.stringify(payload), FILE_PW);
  return JSON.stringify({ manifest: { version: 1, exportedAt: 1 }, ...sealed });
}

function syncWith(result: SyncResult | null = null) {
  const adapter = {
    sent: result,
    upload: async (data: Uint8Array, metadata: SyncResult['metadata']) => { adapter.sent = { data, metadata }; },
    download: async () => adapter.sent,
  };
  return { adapter, engine: new SyncEngine(adapter as unknown as SyncAdapter) };
}
async function remote(payload: unknown) {
  const data = utf8(JSON.stringify(await sealWithPassword(JSON.stringify(payload), FILE_PW)));
  return syncWith({ data, metadata: { deviceId: 'other', timestamp: 1, version: 3 } }).engine;
}

describe('backup, sync and device transfer', () => {
  beforeAll(async () => {
    await vault.init();
    await vault.erase();
    await vault.create(PASSWORD);
  });
  beforeEach(clear);

  it('round-trips a backup that reveals nothing without its password', async () => {
    await seed();
    const file = await makeBackup();
    expect(file).not.toMatch(/PRIVATE-TEXT|mine/);
    expect(Object.keys(backup.readManifest(file)).sort()).toEqual(['exportedAt', 'version']);
    await expect(backup.open(file, 'wrong password')).rejects.toThrow('Incorrect backup password');
    await expect(backup.open('a'.repeat(MAX_IMPORT_FILE_SIZE + 1), FILE_PW)).rejects.toThrow('too large');

    await clear();
    expect(await restore(file, 'replace')).toEqual({ recordsImported: 1, cyclesImported: 1, profileImported: true });
    expect(await record('mine')).toEqual(note('mine', 'PRIVATE-TEXT'));
    expect(await cycleRow('cycle')).toEqual(cycle);
  });

  it('merge keeps what is here; replace discards it', async () => {
    await seed();
    const file = await makeBackup();
    await db.records.put(encryptRecord(note('mine', 'edited since')));
    await db.records.put(encryptRecord(note('extra', 'new since')));

    expect(await restore(file, 'merge')).toEqual({ recordsImported: 0, cyclesImported: 0, profileImported: false });
    expect((await record('mine')).data).toMatchObject({ content: 'edited since' });

    await restore(file, 'replace');
    expect((await record('mine')).data).toMatchObject({ content: 'PRIVATE-TEXT' });
    expect(await db.records.get('extra')).toBeUndefined();
  });

  it('changes nothing when a restore or pull is malformed or conflicts', async () => {
    await seed();
    const period = (id: string): HealthRecord => ({
      ...note(id, ''), type: 'period', data: { date: cycle.startDate, flowIntensity: 'light' },
    });
    await db.records.put(encryptRecord(period('here')));
    const before = await stored();
    const malformed = { ...empty, records: [{ type: 'note', data: {} }] };

    await expect(restore(await forged(malformed), 'replace')).rejects.toThrow('Backup file contents are invalid');
    await expect((await remote(malformed)).pull(FILE_PW)).rejects.toThrow('Sync file contents are invalid');
    const clash = { ...empty, records: [note('other', ''), period('there')] };
    await expect(restore(await forged(clash), 'merge')).rejects.toThrow(/period is already logged/);
    expect(await stored()).toEqual(before);

    // An older backup that already holds two entries for one day still restores
    await restore(await forged({ ...empty, records: [period('a'), period('b')] }), 'replace');
    expect(await db.records.count()).toBe(2);
    expect(await db.cycles.count()).toBe(1);
  });

  it('skips and counts damaged rows, and fails if nothing at all can be read', async () => {
    await seed();
    await db.records.put(garbage);
    const { file, unreadable } = await backup.create(FILE_PW);
    expect(unreadable).toBe(1);
    expect((await backup.open(await read(file), FILE_PW)).records.map((r) => r.id)).toEqual(['mine']);
    expect(await syncWith().engine.push(FILE_PW)).toEqual({ unreadable: 1 });

    await clear();
    await db.records.put(garbage);
    await expect(backup.create(FILE_PW)).rejects.toThrow('could not be read');
  });

  it('never carries or revives deleted content through backup, merge or sync', async () => {
    await seed();
    const old = await makeBackup();
    const deletedCycle = toCycleTombstone('cycle', 99);
    await records.remove('mine');
    await db.cycles.put(encryptCycleData(deletedCycle));
    const tombstone = await record('mine');

    const carried = await backup.open(await makeBackup(), FILE_PW);
    expect(JSON.stringify(carried)).not.toContain('PRIVATE-TEXT');
    expect(carried.cycles).toEqual([deletedCycle]);

    await restore(old, 'merge');
    const newer = { ...cycle, startDate: cycle.startDate + 86_400_000 };
    await (await remote({ ...empty, records: [note('mine', 'PRIVATE-TEXT')], cycles: [newer] })).pull(FILE_PW);
    expect(await record('mine')).toEqual(tombstone);
    expect(await cycleRow('cycle')).toEqual(deletedCycle);

    // Deleted entries that arrive with their content intact are scrubbed
    const dirty = (id: string) => ({ ...note(id, 'LEAKED'), type: 'mood' as const, tags: ['t'], deletedAt: 50 });
    const dirtyCycle = (id: string) => ({ ...cycle, id, periodLength: 5, deletedAt: 60 });
    await restore(await forged({ ...empty, records: [dirty('b')], cycles: [dirtyCycle('b')] }), 'merge');
    await db.cycles.put(encryptCycleData({ ...cycle, id: 's' }));
    await (await remote({ ...empty, records: [dirty('s')], cycles: [dirtyCycle('s')] })).pull(FILE_PW);
    for (const id of ['b', 's']) {
      expect(await record(id)).toEqual(toTombstone(dirty(id), 50));
      expect(await cycleRow(id)).toEqual(toCycleTombstone(id, 60));
    }
  });

  it('pushes only sealed data and pulls it back', async () => {
    await seed();
    const { adapter, engine } = syncWith();
    await expect(engine.push('')).rejects.toThrow();
    expect(adapter.sent).toBeNull();
    await engine.push(FILE_PW);
    expect(Buffer.from(adapter.sent!.data).toString()).not.toMatch(/PRIVATE-TEXT|mine|cycle|"note"/);

    await clear();
    await expect(engine.pull('wrong passphrase')).rejects.toThrow(/passphrase/);
    expect(await db.records.count()).toBe(0);
    expect(await engine.pull(FILE_PW)).toMatchObject({ recordsAdded: 1, cyclesAdded: 1, profileUpdated: true });
    expect(await record('mine')).toEqual(note('mine', 'PRIVATE-TEXT'));

    adapter.sent!.metadata.version = 2;
    await expect(engine.pull(FILE_PW)).rejects.toThrow('Unsupported sync file format');
  });

  it('merges a pull last-write-wins, replacing damaged rows and following deleted periods', async () => {
    await db.records.put(encryptRecord(note('older', 'local', 10)));
    await db.records.put(encryptRecord(note('newer', 'local', 30)));
    const [logged] = await records.add([
      { type: 'period', data: { date: cycle.startDate, flowIntensity: 'light' }, tags: [] },
    ]);
    await db.records.put({ ...garbage, id: 'damaged' });
    const incoming = [
      note('older', 'remote', 20), note('newer', 'remote', 20), note('damaged', 'remote'),
      toTombstone(logged, logged.updatedAt + 1),
    ];
    const result = await (await remote({ ...empty, records: incoming })).pull(FILE_PW);

    expect(result).toMatchObject({ recordsAdded: 1, recordsUpdated: 2 });
    const content = async (id: string) => (await record(id)).data;
    expect(await content('older')).toMatchObject({ content: 'remote' });
    expect(await content('newer')).toMatchObject({ content: 'local' });
    expect(await content('damaged')).toMatchObject({ content: 'remote' });
    const live = (await db.cycles.toArray()).map(decryptCycleData).filter((c) => !c.deletedAt);
    expect(live).toEqual([]);
  });

  function receive(sender: TransferSender) {
    const receiver = new TransferReceiver();
    for (let seq = 0; ; seq++) {
      const data = receiver.add(sender.frame(seq));
      if (data) return data;
    }
  }

  it('transfers the vault to another device under the same password only', async () => {
    await seed();
    await expect(transfer.prepare(PASSWORD + '!')).rejects.toThrow('Incorrect password');
    const { sender, unreadable } = await transfer.prepare(PASSWORD);
    expect(unreadable).toBe(0);
    const data = receive(sender);
    await expect(transfer.open(data, PASSWORD + '!')).rejects.toThrow('Incorrect password');

    await vault.erase();
    const payload = await transfer.open(data, PASSWORD);
    expect(payload).toEqual({ records: [note('mine', 'PRIVATE-TEXT')], cycles: [cycle], profile: user });
    await vault.create(PASSWORD);
    expect(await backup.restore(payload, 'replace')).toMatchObject({ recordsImported: 1 });
  });

  it('refuses sealed data that is not a transfer', async () => {
    const seal = async (message: Uint8Array) => {
      const { salt, nonce, ciphertext } = await sealBytesWithPassword(message, PASSWORD);
      return new Uint8Array([...salt, ...nonce, ...ciphertext]);
    };
    // A backup is uncompressed; the second is compressed but lacks the purpose mark
    for (const message of [utf8(JSON.stringify(empty)), await compress(utf8(JSON.stringify(empty)))]) {
      await expect(transfer.open(await seal(new Uint8Array(message)), PASSWORD)).rejects.toThrow('could not be read');
    }
  });

  it('refuses export, restore and pull from a tab holding a replaced key', async () => {
    await seed();
    const engine = await remote(empty);
    const operations = [
      () => backup.create(FILE_PW),
      () => backup.restore(empty, 'replace'),
      () => engine.pull(FILE_PW),
    ];
    const keys = (await db.keyStore.get('primary'))!;
    for (const operation of operations) {
      expect(await vault.unlock(PASSWORD)).toBe(true);
      // Another tab changes the password while this one stays unlocked
      await db.keyStore.put({ ...keys, encryptedVaultKey: 'cm90YXRlZA==' });
      await expect(operation()).rejects.toThrow('Vault is locked');
      expect(vault.isUnlocked()).toBe(false);
      await db.keyStore.put(keys);
    }
    expect(await db.records.count()).toBe(1);
  });

  it('will not send codes protected by a guessable password', async () => {
    await vault.erase();
    await vault.create('passwordpassword');
    await expect(transfer.prepare('passwordpassword')).rejects.toThrow('too easy to guess');
  });
});
