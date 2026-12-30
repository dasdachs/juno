import { useState } from 'react';
import { RELEASES_URL } from '../../lib/projectLinks';
import { CURRENT_RELEASE } from '../release/release';
import { ReleaseNotes } from '../release/ReleaseNotes';
import { Button, Dialog, Icon, ListItem } from '../ui';

/** This version's notes. A build without any links to the full changelog instead. */
export function ReleaseNotesRow({ release = CURRENT_RELEASE }) {
  const [isOpen, setIsOpen] = useState(false);
  const row = { icon: 'new_releases', headline: "What's new" };

  if (release.notes.length === 0) {
    return (
      <ListItem {...row} supporting="All changes on GitHub"
        trailing={<Icon name="open_in_new" size="small" />} href={RELEASES_URL} />
    );
  }

  return (
    <>
      <ListItem {...row} supporting="Changes in this version" onClick={() => setIsOpen(true)} />
      <Dialog isOpen={isOpen} onClose={() => setIsOpen(false)} title="What's new"
        actions={<Button variant="text" onClick={() => setIsOpen(false)}>Close</Button>}>
        <p className="supporting">{release.label}</p>
        <ReleaseNotes notes={release.notes} />
      </Dialog>
    </>
  );
}
