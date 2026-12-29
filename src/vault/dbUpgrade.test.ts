import Dexie from 'dexie';
import { expect, it } from 'vitest';
import { db } from './db';

it('the v2 schema upgrade erases plaintext columns written under v1', async () => {
  db.close();
  await Dexie.delete('JunoVault');
  const v1 = new Dexie('JunoVault');
  v1.version(1).stores({
    records: 'id, category, timestamp, cycleId', keyStore: 'id', settings: 'id',
    userProfile: 'id', cycles: 'id, startDate',
  });
  const row = (id: string) => ({ id, nonce: 'n', ciphertext: 'c', version: 2 });
  await v1.table('records').put({ ...row('r'), category: 'period', timestamp: 111, cycleId: 'cy' });
  await v1.table('cycles').put({ ...row('cy'), startDate: 999 });
  await v1.table('settings').put({ id: 'primary', sessionTimeout: 5000, lastUnlockedAt: 12345 });
  v1.close();

  await db.open();

  expect(await db.records.toArray()).toEqual([row('r')]);
  expect(await db.cycles.toArray()).toEqual([row('cy')]);
  expect(await db.settings.get('primary')).toEqual({ id: 'primary', sessionTimeout: 5000 });
});
