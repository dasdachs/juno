import { db } from './db';
import { decryptRecord, encryptRecord, generateId, isUnlocked, toTombstone } from './crypto';
import { reconcilePeriodHistory } from './periodHistory';
import { isSameDay } from './predictions';
import type { HealthRecord } from './types';

export type NewRecord = Omit<HealthRecord, 'id' | 'createdAt' | 'updatedAt'>;

export async function addRecords(inputs: NewRecord[]): Promise<HealthRecord[]> {
  if (!isUnlocked()) throw new Error('Vault is locked');
  const now = Date.now();
  const records = inputs.map(input => ({ id: generateId(), createdAt: now, updatedAt: now, ...input }));
  const periods = records.filter(record => record.type === 'period');
  await db.transaction('rw', db.records, db.cycles, async () => {
    await db.records.bulkAdd(records.map(encryptRecord));
    if (periods.length) await reconcilePeriodHistory(new Set(periods.map(record => record.id)));
  });
  return records;
}

async function changeRecord(id: string, change: (record: HealthRecord) => HealthRecord) {
  if (!isUnlocked()) throw new Error('Vault is locked');
  await db.transaction('rw', db.records, db.cycles, async () => {
    const row = await db.records.get(id);
    const previous = row && decryptRecord(row);
    if (!previous || previous.deletedAt) throw new Error('Record not found');
    const updated = change(previous);
    await db.records.put(encryptRecord(updated));
    if (previous.type === 'period' || updated.type === 'period') {
      const moved = updated.type === 'period' &&
        (previous.type !== 'period' || !isSameDay(previous.data.date, updated.data.date));
      await reconcilePeriodHistory(moved ? new Set([id]) : undefined);
    }
  });
}

export function updateRecord(id: string, updates: Partial<HealthRecord>) {
  return changeRecord(id, record => ({ ...record, ...updates, id, updatedAt: Date.now() }));
}

export function deleteRecord(id: string) {
  return changeRecord(id, record => toTombstone(record, Date.now()));
}
