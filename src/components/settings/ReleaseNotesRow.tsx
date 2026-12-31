import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RELEASES_URL } from '../../lib/projectLinks';
import { CURRENT_RELEASE } from '../release/release';
import { ReleaseNotes } from '../release/ReleaseNotes';
import { Button, Dialog, Icon, ListItem } from '../ui';

/** This version's notes. A build without any links to the full changelog instead. */
export function ReleaseNotesRow({ release = CURRENT_RELEASE }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const row = { icon: 'new_releases', headline: t('release.whatsNew') };

  if (release.notes.length === 0) {
    return (
      <ListItem {...row} supporting={t('release.allChanges')}
        trailing={<Icon name="open_in_new" size="small" />} href={RELEASES_URL} />
    );
  }

  return (
    <>
      <ListItem {...row} supporting={t('release.changes')} onClick={() => setIsOpen(true)} />
      <Dialog isOpen={isOpen} onClose={() => setIsOpen(false)} title={t('release.whatsNew')}
        actions={<Button variant="text" onClick={() => setIsOpen(false)}>{t('common.close')}</Button>}>
        <p className="supporting">{release.label}</p>
        <ReleaseNotes notes={release.notes} />
      </Dialog>
    </>
  );
}
