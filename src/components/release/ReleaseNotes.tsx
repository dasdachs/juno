import { useTranslation } from 'react-i18next';
import { RELEASES_URL } from '../../lib/projectLinks';

/** The changes in one version, with a way to the full changelog. */
export function ReleaseNotes({ notes }: { notes: string[] }) {
  const { t } = useTranslation();
  return (
    <div className="release-notes">
      <ul>{notes.map((note) => <li key={note}>{note}</li>)}</ul>
      <a className="link" href={RELEASES_URL} target="_blank" rel="noopener noreferrer">
        {t('release.allChanges')}
      </a>
    </div>
  );
}
