import type { RecordType, DayData } from './types';

interface RecordTypeMeta {
  /** Material Symbols name. */
  icon: string;
  /** Accent class (see theme.css) for badges and tiles of this type. */
  tone: string;
  /** Whether the given calendar day already has an entry of this type. */
  isLogged: (day: DayData) => boolean;
}

export const RECORD_TYPE_META: Record<RecordType, RecordTypeMeta> = {
  period: {
    icon: 'water_drop',
    tone: 'tone-period',
    isLogged: (day) => day.isPeriod,
  },
  symptom: {
    icon: 'sick',
    tone: 'tone-symptom',
    isLogged: (day) => day.hasSymptoms,
  },
  mood: {
    icon: 'mood',
    tone: 'tone-mood',
    isLogged: (day) => day.hasMood,
  },
  intimacy: {
    icon: 'favorite',
    tone: 'tone-intimacy',
    isLogged: (day) => day.hasIntimacy,
  },
  note: {
    icon: 'description',
    tone: 'tone-note',
    isLogged: (day) => day.hasNote,
  },
};

/** Record types in the order they are offered to the user. */
export const RECORD_TYPE_ORDER: RecordType[] = [
  'period',
  'symptom',
  'mood',
  'intimacy',
  'note',
];
