import type { CycleData, HealthRecord } from '../lib/types';

/**
 * A deleted record keeps only what sync needs to propagate the deletion: its
 * ID and when it was deleted. What kind of entry it was and when it was
 * created are erased along with its content.
 */
export function toTombstone(record: HealthRecord, deletedAt: number): HealthRecord {
  return {
    id: record.id,
    type: 'note',
    createdAt: deletedAt,
    updatedAt: deletedAt,
    deletedAt,
    data: {} as HealthRecord['data'],
    tags: [],
  };
}

/** Deleted records coming from a backup or sync file must never carry content. */
export function scrubIfDeleted(record: HealthRecord): HealthRecord {
  return record.deletedAt ? toTombstone(record, record.deletedAt) : record;
}

/** A deleted cycle keeps only its ID and deletion time. */
export function toCycleTombstone(id: string, deletedAt: number): CycleData {
  return { id, cycleNumber: 0, startDate: 0, deletedAt };
}

export function scrubCycleIfDeleted(cycle: CycleData): CycleData {
  return cycle.deletedAt ? toCycleTombstone(cycle.id, cycle.deletedAt) : cycle;
}
