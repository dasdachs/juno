import { useState, useEffect, useCallback } from 'react';
import { liveQuery } from 'dexie';
import { db } from '../lib/db';
import { isSameDay } from '../lib/predictions';
import { addRecords, updateRecord, deleteRecord, type NewRecord } from '../lib/recordWrites';
import { decryptRecord, isUnlocked } from '../lib/crypto';
import type { HealthRecord, RecordType, EncryptedRecord } from '../lib/types';

interface UseRecordsResult {
  records: HealthRecord[];
  isLoading: boolean;
  error: string | null;
  addRecord: (record: NewRecord) => Promise<HealthRecord>;
  updateRecord: (id: string, updates: Partial<HealthRecord>) => Promise<void>;
  deleteRecord: (id: string) => Promise<void>;
  getRecord: (id: string) => Promise<HealthRecord | null>;
  getRecordsByDate: (date: number) => HealthRecord[];
  refresh: () => Promise<void>;
}

interface UseRecordsOptions {
  type?: RecordType;
  search?: string;
  dateRange?: {
    start: number;
    end: number;
  };
}

export function useRecords(options: UseRecordsOptions = {}): UseRecordsResult {
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    if (!isUnlocked()) {
      setRecords([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Entry type and timestamps exist only inside the ciphertext, so
      // filtering and ordering happen after decryption.
      const encryptedRecords: EncryptedRecord[] = await db.records.toArray();

      const decryptedRecords = encryptedRecords
        .map((er) => {
          try {
            return decryptRecord(er);
          } catch {
            // Skip records that can't be decrypted
            return null;
          }
        })
        .filter((r): r is HealthRecord => r !== null && !r.deletedAt)
        .filter((r) => !options.type || r.type === options.type)
        .sort((a, b) => b.updatedAt - a.updatedAt);

      // Filter by search term if provided
      let filteredRecords = decryptedRecords;
      if (options.search) {
        const searchLower = options.search.toLowerCase();
        filteredRecords = filteredRecords.filter((record) => {
          const dataStr = JSON.stringify(record.data).toLowerCase();
          const tagsStr = record.tags.join(' ').toLowerCase();
          return dataStr.includes(searchLower) || tagsStr.includes(searchLower);
        });
      }

      // Filter by date range if provided
      if (options.dateRange) {
        const { start, end } = options.dateRange;
        filteredRecords = filteredRecords.filter((record) => {
          // Get the date from record data
          const recordData = record.data as { date?: number };
          if (recordData.date) {
            return recordData.date >= start && recordData.date <= end;
          }
          return false;
        });
      }

      setRecords(filteredRecords);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load records');
    } finally {
      setIsLoading(false);
    }
  }, [options.type, options.search, options.dateRange]);

  useEffect(() => {
    // Forms and calendar readers are separate hook instances. Observe encrypted
    // row changes so every reader refreshes, without plaintext indexes/events.
    const subscription = liveQuery(loadRecords).subscribe();
    return () => subscription.unsubscribe();
  }, [loadRecords]);

  const addRecord = useCallback(async (input: NewRecord) => {
    const [record] = await addRecords([input]);
    await loadRecords();
    return record;
  }, [loadRecords]);

  const update = useCallback(async (id: string, updates: Partial<HealthRecord>) => {
    await updateRecord(id, updates);
    await loadRecords();
  }, [loadRecords]);

  const remove = useCallback(async (id: string) => {
    await deleteRecord(id);
    await loadRecords();
  }, [loadRecords]);

  const getRecord = useCallback(async (id: string): Promise<HealthRecord | null> => {
    if (!isUnlocked()) {
      return null;
    }

    const encrypted = await db.records.get(id);
    if (!encrypted) {
      return null;
    }

    try {
      return decryptRecord(encrypted);
    } catch {
      return null;
    }
  }, []);

  const getRecordsByDate = useCallback(
    (date: number) => records.filter(record => isSameDay(record.data.date, date)),
    [records]
  );

  return {
    records,
    isLoading,
    error,
    addRecord,
    updateRecord: update,
    deleteRecord: remove,
    getRecord,
    getRecordsByDate,
    refresh: loadRecords,
  };
}
