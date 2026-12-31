import { useTranslation } from 'react-i18next';
import { useDateFormat } from '../../contexts/DateFormatContext';
import { formatLongDate, type DateFormatStyle } from '../../lib/dateFormat';
import { Card, List, ListItem } from '../ui';
import ThemeSwitcher from './ThemeSwitcher';

const DATE_FORMAT_STYLES: DateFormatStyle[] = ['us', 'international', 'iso'];
const DATE_FORMAT_PREVIEW_DATE = new Date(2024, 0, 15);

export function PreferencesSection() {
  const { t } = useTranslation();
  const { dateFormat, setDateFormat } = useDateFormat();

  return (
    <section>
      <h2 className="section-title">{t('settings.preferences')}</h2>
      <Card variant="outlined" className="settings-card">
        <List>
          <ListItem icon="palette" headline={t('settings.theme.title')} supporting={t('settings.theme.hint')} />
        </List>
        <div className="settings-options">
          <ThemeSwitcher />
        </div>
        <hr />
        <List>
          <ListItem
            icon="calendar_month"
            headline={t('settings.dateFormat')}
            supporting={t('settings.dateFormatHint')}
          />
        </List>
        <div className="tile-grid settings-options">
          {DATE_FORMAT_STYLES.map((style) => (
            <button
              key={style}
              type="button"
              className="tile"
              aria-pressed={dateFormat === style}
              onClick={() => setDateFormat(style)}
            >
              <span className="bold">{t(`dateFormat.${style}`)}</span>
              <span className="small-text">{formatLongDate(DATE_FORMAT_PREVIEW_DATE, style)}</span>
            </button>
          ))}
        </div>
      </Card>
    </section>
  );
}
