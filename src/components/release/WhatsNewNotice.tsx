import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { logger } from '../../lib/logger';
import { useServices } from '../../services/ServicesContext';
import { IconButton, Notice } from '../ui';
import { CURRENT_RELEASE } from './release';
import { ReleaseNotes } from './ReleaseNotes';

/** Keeps the calendar in view. Settings > About lists them all. */
const MAX_NOTES = 3;

/** Shows what changed after an update, until it is closed. A first visit has nothing to compare with. */
export function WhatsNewNotice({ release = CURRENT_RELEASE }) {
  const { t } = useTranslation();
  const { settings } = useServices();
  const [isNew, setIsNew] = useState(Boolean(release.isExample));
  const { label, notes, isExample } = release;

  useEffect(() => {
    if (notes.length === 0 || isExample) return;
    settings.get()
      .then(({ seenRelease }) => {
        if (seenRelease === undefined) return settings.update({ seenRelease: label });
        setIsNew(seenRelease !== label);
      })
      .catch((error) => logger.error('Could not check for release notes:', error));
  }, [settings, label, notes, isExample]);

  if (!isNew) return null;

  const close = () => {
    setIsNew(false);
    if (isExample) return;
    settings.update({ seenRelease: label })
      .catch((error) => logger.error('Could not remember the release notes as read:', error));
  };

  return (
    <div className="page-notice">
      <Notice icon="new_releases" title={t('release.whatsNewIn', { version: label.replace('Version ', '') })}>
        <ReleaseNotes notes={notes.slice(0, MAX_NOTES)} />
      </Notice>
      <IconButton icon="close" label={t('release.closeWhatsNew')} onClick={close} />
    </div>
  );
}
