import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useServices } from '../../services/ServicesContext';
import type { InstallOption } from '../../services/types';
import { Button, IconButton, Notice } from '../ui';

/** Suggests installing Juno, in the way this browser allows. Closing it is final. */
export function InstallNotice() {
  const { t } = useTranslation();
  const { install } = useServices();
  const [option, setOption] = useState<InstallOption>('none');

  useEffect(() => install.observe(setOption), [install]);

  if (option === 'none') return null;

  return (
    <div className="install-notice">
      <Notice icon="install_mobile" title={t('install.title')}>
        <p>{t(`install.howTo.${option}`)}</p>
        {option === 'dialog' && (
          <Button variant="text" onClick={() => void install.install().catch(() => {})}>
            {t('install.install')}
          </Button>
        )}
      </Notice>
      <IconButton icon="close" label={t('install.dismiss')} onClick={install.dismiss} />
    </div>
  );
}
