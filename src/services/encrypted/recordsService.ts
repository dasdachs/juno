import { t } from 'i18next';
import { db, decryptRecord, encryptRecord, generateId, isUnlocked, toTombstone } from '../../vault';
import { reconcilePeriodHistory } from '../../lib/periodHistory';
import { isSameDay } from '../../lib/predictions';
import type { HealthRecord } from '../../lib/types';
import type { NewRecord, RecordsService } from '../types';
import { observeRows, readable } from './observe';

// Entry type and timestamps exist only inside the ciphertext, so filtering and
// ordering happen after decryption.
async function readRecords(): Promise<HealthRecord[]> {
  return readable(await db.records.toArray(), decryptRecord)
    .filter((record) => !record.deletedAt)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

async function addRecords(inputs: NewRecord[]): Promise<HealthRecord[]> {
  if (!isUnlocked()) throw new Error(t('errors.vaultLocked'));
  const now = Date.now();
  const records = inputs.map(input => ({ id: generateId(), createdAt: now, updatedAt: now, ...input }));
  const periods = records.filter(record => record.type === 'period');
  await db.transaction('rw', db.records, db.cycles, db.keyStore, async () => {
    await db.records.bulkAdd(records.map(encryptRecord));
    if (periods.length) await reconcilePeriodHistory(new Set(periods.map(record => record.id)));
  });
  return records;
}

async function changeRecord(id: string, change: (record: HealthRecord) => HealthRecord) {
  if (!isUnlocked()) throw new Error(t('errors.vaultLocked'));
  await db.transaction('rw', db.records, db.cycles, db.keyStore, async () => {
    const row = await db.records.get(id);
    const previous = row && decryptRecord(row);
    if (!previous || previous.deletedAt) throw new Error('Record not found');
    const updated = change(previous);
    await db.records.put(encryptRecord(updated));
    if (previous.type === 'period' || updated.type === 'period') {
      const moved = updated.type === 'period' &&
        (previous.type !== 'period' || !isSameDay(previous.data.date, updated.data.date));
      const left = previous.type === 'period' && (moved || updated.type !== 'period');
      await reconcilePeriodHistory(moved ? new Set([id]) : undefined, left ? [previous.data.date] : []);
    }
  });
}

export const recordsService: RecordsService = {
  observe: observeRows(readRecords),
  add: addRecords,
  update: (id, changes) =>
    changeRecord(id, record => ({ ...record, ...changes, id, updatedAt: Date.now() })),
  remove: (id) => changeRecord(id, record => toTombstone(record, Date.now())),
};
