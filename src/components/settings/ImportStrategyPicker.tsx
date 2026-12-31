import { useTranslation } from 'react-i18next';
import { Radio } from '../ui';

interface ImportStrategyPickerProps {
  strategy: 'replace' | 'merge';
  onChange: (strategy: 'replace' | 'merge') => void;
}

export function ImportStrategyPicker({ strategy, onChange }: ImportStrategyPickerProps) {
  const { t } = useTranslation();
  return (
    <div className="stack tight">
      <p className="supporting bold">{t('data.import.strategy')}</p>
      <div>
        <Radio
          name="import-strategy"
          value="merge"
          label={t('data.import.merge')}
          checked={strategy === 'merge'}
          onChange={() => onChange('merge')}
        />
        <p className="supporting radio-supporting">{t('data.import.mergeHint')}</p>
      </div>
      <div>
        <Radio
          name="import-strategy"
          value="replace"
          label={t('data.import.replace')}
          checked={strategy === 'replace'}
          onChange={() => onChange('replace')}
        />
        <p className="supporting radio-supporting">{t('data.import.replaceHint')}</p>
      </div>
    </div>
  );
}
