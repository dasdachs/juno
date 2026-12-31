import { useTranslation } from 'react-i18next';
import { Button } from '../ui';
import type { SetupMode } from './UnlockIntro';

/** Ways to start with existing data instead of an empty vault. */
export function FirstRunOptions({ onChoose }: { onChoose: (mode: SetupMode) => void }) {
  const { t } = useTranslation();
  return (
    <div className="stack tight">
      <Button variant="text" icon="qr_code_scanner" fullWidth onClick={() => onChoose('pair')}>
        {t('pair.choose')}
      </Button>
      <Button variant="text" icon="upload" fullWidth onClick={() => onChoose('restore')}>
        {t('restore.choose')}
      </Button>
    </div>
  );
}
