import { useTranslation } from 'react-i18next';
import type { SymptomType, SymptomSeverity, SymptomEntry } from '../../lib/types';
import { Chip } from '../ui';

interface SymptomSeverityListProps {
  symptoms: SymptomEntry[];
  onChange: (type: SymptomType, severity: SymptomSeverity) => void;
}

const SEVERITIES: SymptomSeverity[] = [1, 2, 3];

/** Severity controls for the selected symptoms. */
export function SymptomSeverityList({ symptoms, onChange }: SymptomSeverityListProps) {
  const { t } = useTranslation();
  return (
    <div className="stack tight">
      <p className="picker-label">{t('logging.severity')}</p>
      {symptoms.map((entry) => (
        <div key={entry.type} className="severity-row">
          <span>{t(`symptom.${entry.type}`)}</span>
          <div className="chip-set">
            {SEVERITIES.map((severity) => (
              <Chip
                key={severity}
                selected={entry.severity === severity}
                onClick={() => onChange(entry.type, severity)}
              >
                {t(`severity.${severity}`)}
              </Chip>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
