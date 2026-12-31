import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { CyclePrediction } from '../../lib/types';
import { Card, Chip } from '../ui';
import { InsightsSection } from './InsightsSection';

const CONFIDENCE_CLASS: Record<CyclePrediction['confidence'], string> = {
  high: 'primary-container',
  medium: 'tertiary-container',
  low: '',
};

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="detail-row">
      <span>{label}</span>
      <span>{children}</span>
    </div>
  );
}

export function PredictionCard({ prediction }: { prediction: CyclePrediction }) {
  const { t } = useTranslation();
  return (
    <InsightsSection title={t('insights.prediction')} icon="target">
      <Card variant="outlined">
        <DetailRow label={t('insights.confidence')}>
          <Chip className={CONFIDENCE_CLASS[prediction.confidence]}>
            {t(`insights.confidenceLevel.${prediction.confidence}`)}
          </Chip>
        </DetailRow>
        <DetailRow label={t('insights.basedOn')}>{t('insights.cycles', { count: prediction.basedOnCycles })}</DetailRow>
        <DetailRow label={t('insights.predictedCycleLength')}>{t('common.days', { count: prediction.cycleLength })}</DetailRow>
        <DetailRow label={t('insights.predictedPeriodLength')}>{t('common.days', { count: prediction.periodLength })}</DetailRow>
      </Card>
    </InsightsSection>
  );
}
