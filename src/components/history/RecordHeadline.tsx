import { useTranslation } from 'react-i18next';
import type { HealthRecord, IntimacyData, MoodData, PeriodData, SymptomData } from '../../lib/types';
import { RECORD_TYPE_META } from '../../lib/recordTypeMeta';
import { Chip } from '../ui';

function Tags({ labels, tone }: { labels: string[]; tone: string }) {
  return (
    <div className="entry-tags">
      {labels.map((label, i) => (
        <Chip key={i} className={tone}>
          {label}
        </Chip>
      ))}
    </div>
  );
}

/** The main line of a history entry: what was logged. */
export function RecordHeadline({ record }: { record: HealthRecord }) {
  const { t } = useTranslation();
  const tone = RECORD_TYPE_META[record.type].tone;

  switch (record.type) {
    case 'period': {
      const data = record.data as PeriodData;
      return <>{t('flowSummary', { flow: t(`flow.${data.flowIntensity}`) })}</>;
    }
    case 'symptom': {
      const data = record.data as SymptomData;
      const labels = data.symptoms.map((s) => t(`symptom.${s.type}`, { defaultValue: s.type }));
      return <Tags labels={labels} tone={tone} />;
    }
    case 'mood': {
      const data = record.data as MoodData;
      const labels = data.moods.map((m) => t(`mood.${m}`, { defaultValue: m }));
      return <Tags labels={labels} tone={tone} />;
    }
    case 'intimacy': {
      const { type } = record.data as IntimacyData;
      return <>{t(`intimacyType.${type}`, { defaultValue: type })}</>;
    }
    case 'note': {
      const data = record.data as { title?: string; content: string };
      return <>{data.title || data.content}</>;
    }
    default:
      return null;
  }
}
