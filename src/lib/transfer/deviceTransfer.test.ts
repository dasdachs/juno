import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import {
  createVault, encryptCycleData, encryptRecord, encryptUserProfile, generateId, initCrypto, lock, sealBytesWithPassword,
} from '../crypto';
import { clearAllData, db } from '../db';
import { importPayload } from '../exportImport';
import type { HealthRecord, UserProfile } from '../types';
import { compress } from './compression';
import { openTransfer, prepareTransfer } from './deviceTransfer';
import { TransferReceiver, type TransferSender } from './frames';

const PASSWORD = 'violet harbor tractor mellow quartz';

const note = (content: string): HealthRecord => ({
  id: generateId(), type: 'note', createdAt: 1, updatedAt: 2, data: { date: 1, title: '', content }, tags: [],
} as HealthRecord);
const profile: UserProfile = {
  id: 'primary', averageCycleLength: 28, averagePeriodLength: 5, weekStartsOn: 1, createdAt: 1, updatedAt: 2,
};

function receive(sender: TransferSender): Uint8Array {
  const receiver = new TransferReceiver();
  for (let seq = 0; ; seq++) {
    const data = receiver.add(sender.frame(seq));
    if (data) return data;
  }
}

async function seal(value: unknown): Promise<Uint8Array> {
  const json = new Uint8Array(new TextEncoder().encode(JSON.stringify(value)));
  const { salt, nonce, ciphertext } = await sealBytesWithPassword(await compress(json), PASSWORD);
  return new Uint8Array([...salt, ...nonce, ...ciphertext]);
}

describe('device transfer', () => {
  beforeAll(initCrypto);
  beforeEach(clearAllData);

  it('recreates the vault on another device under the same password', async () => {
    await createVault(PASSWORD);
    const records = [note('žena – first'), note('second')];
    const cycle = { id: generateId(), cycleNumber: 1, startDate: 5 };
    for (const record of records) await db.records.put(encryptRecord(record));
    await db.cycles.put(encryptCycleData(cycle));
    await db.userProfile.put(encryptUserProfile(profile));
    const { sender, unreadable } = await prepareTransfer(PASSWORD);
    expect(unreadable).toBe(0);

    lock();
    await clearAllData();
    const payload = await openTransfer(receive(sender), PASSWORD);
    expect(payload.records).toHaveLength(2);
    expect(payload.records).toEqual(expect.arrayContaining(records));
    expect(payload.cycles).toEqual([cycle]);
    expect(payload.profile).toEqual(profile);

    await createVault(PASSWORD);
    expect(await importPayload(payload, 'replace')).toEqual({
      recordsImported: 2, cyclesImported: 1, profileImported: true,
    });
  });

  it('refuses a wrong password on either side', async () => {
    await createVault(PASSWORD);
    await expect(prepareTransfer(PASSWORD + '!')).rejects.toThrow('Incorrect password');
    const { sender } = await prepareTransfer(PASSWORD);
    await expect(openTransfer(receive(sender), PASSWORD + '!')).rejects.toThrow(/Incorrect password/);
  });

  it('does not show codes protected by a guessable password', async () => {
    await createVault('passwordpassword');
    await expect(prepareTransfer('passwordpassword')).rejects.toThrow(/too easy to guess/);
  });

  it('does not send from a locked vault', async () => {
    await createVault(PASSWORD);
    lock();
    await expect(prepareTransfer(PASSWORD)).rejects.toThrow('Vault is locked');
  });

  it('refuses sealed data that is not a transfer, or is malformed', async () => {
    const empty = { records: [], cycles: [], profile: null };
    await expect(openTransfer(await seal(empty), PASSWORD)).rejects.toThrow(/could not be read/);
    await expect(
      openTransfer(await seal({ ...empty, purpose: 'juno-device-transfer', records: [{}] }), PASSWORD)
    ).rejects.toThrow(/could not be read/);
  });
});
