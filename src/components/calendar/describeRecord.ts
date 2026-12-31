import type { TFunction } from 'i18next';
import type {
  HealthRecord,
  PeriodData,
  SymptomData,
  MoodData,
  IntimacyData,
  NoteData,
} from '../../lib/types';

/** Short human-readable summary of a record, used for labels and screen readers. */
export function describeRecord(record: HealthRecord, t: TFunction): string {
  switch (record.type) {
    case 'period': {
      const data = record.data as PeriodData;
      return t('flowSummary', { flow: t(`flow.${data.flowIntensity}`) });
    }
    case 'symptom': {
      const data = record.data as SymptomData;
      return data.symptoms
        .map((s) => t(`symptom.${s.type}`, { defaultValue: s.type }))
        .join(', ');
    }
    case 'mood': {
      const data = record.data as MoodData;
      return data.moods.map((m) => t(`mood.${m}`, { defaultValue: m })).join(', ');
    }
    case 'intimacy': {
      const data = record.data as IntimacyData;
      return t(`intimacyType.${data.type}`, { defaultValue: data.type });
    }
    case 'note': {
      const data = record.data as NoteData;
      return data.title || data.content;
    }
    default:
      return 'record';
  }
}
