import { useTranslation } from 'react-i18next';
import { feedbackMailto, FEEDBACK_EMAIL, NEW_ISSUE_URL, SOURCE_URL } from '../../lib/projectLinks';
import { Card, Icon, List, ListItem } from '../ui';
import { ReleaseNotesRow } from './ReleaseNotesRow';

/** Version, ways to reach the developer, and the source code. */
export function AboutCard() {
  const { t } = useTranslation();
  return (
    <section>
      <h2 className="section-title">{t('about.title')}</h2>
      <Card variant="outlined" className="settings-card">
        <List>
          <ListItem icon="info" headline={t('common.appName')} supporting={__JUNO_BUILD_LABEL__} />
          <ReleaseNotesRow />
          <ListItem
            icon="mail"
            headline={t('about.feedback')}
            supporting={t('about.feedbackHint', { email: FEEDBACK_EMAIL })}
            href={feedbackMailto(__JUNO_BUILD_LABEL__)}
          />
          <ListItem
            icon="forum"
            headline={t('about.issue')}
            supporting={t('about.issueHint')}
            trailing={<Icon name="open_in_new" size="small" />}
            href={NEW_ISSUE_URL}
          />
          <ListItem
            icon="code"
            headline={t('about.source')}
            supporting={t('about.sourceHint')}
            trailing={<Icon name="open_in_new" size="small" />}
            href={SOURCE_URL}
          />
        </List>
      </Card>
    </section>
  );
}
