import { feedbackMailto, FEEDBACK_EMAIL, NEW_ISSUE_URL, SOURCE_URL } from '../../lib/projectLinks';
import { Card, Icon, List, ListItem } from '../ui';
import { ReleaseNotesRow } from './ReleaseNotesRow';

/** Version, ways to reach the developer, and the source code. */
export function AboutCard() {
  return (
    <section>
      <h2 className="section-title">About</h2>
      <Card variant="outlined" className="settings-card">
        <List>
          <ListItem icon="info" headline="Juno" supporting={__JUNO_BUILD_LABEL__} />
          <ReleaseNotesRow />
          <ListItem
            icon="mail"
            headline="Send feedback"
            supporting={`Ideas and problems: ${FEEDBACK_EMAIL}`}
            href={feedbackMailto(__JUNO_BUILD_LABEL__)}
          />
          <ListItem
            icon="forum"
            headline="Post on GitHub"
            supporting="Needs an account. Posts are public, so leave out health details."
            trailing={<Icon name="open_in_new" size="small" />}
            href={NEW_ISSUE_URL}
          />
          <ListItem
            icon="code"
            headline="Source code"
            supporting="See how Juno works on GitHub"
            trailing={<Icon name="open_in_new" size="small" />}
            href={SOURCE_URL}
          />
        </List>
      </Card>
    </section>
  );
}
