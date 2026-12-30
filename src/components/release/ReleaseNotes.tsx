import { RELEASES_URL } from '../../lib/projectLinks';

/** The changes in one version, with a way to the full changelog. */
export function ReleaseNotes({ notes }: { notes: string[] }) {
  return (
    <div className="release-notes">
      <ul>{notes.map((note) => <li key={note}>{note}</li>)}</ul>
      <a className="link" href={RELEASES_URL} target="_blank" rel="noopener noreferrer">
        All changes on GitHub
      </a>
    </div>
  );
}
