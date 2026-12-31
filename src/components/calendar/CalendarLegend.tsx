import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { CenteredSheet, IconButton } from '../ui';
import type { FlowIntensity } from '../../lib/types';

const FLOW_SCALE: FlowIntensity[] = ['spotting', 'light', 'medium', 'heavy', 'very_heavy'];

export function CalendarLegend() {
  const { t } = useTranslation();
  const [isOpen, setOpen] = useState(false);

  return (
    <>
      <div className="calendar-legend" aria-label={t('calendar.legend.label')}>
        <span className="legend-item"><span className="swatch-period" aria-hidden="true" />{t('calendar.legend.period')}</span>
        <span className="legend-item"><span className="swatch-predicted" aria-hidden="true" />{t('calendar.legend.estimate')}</span>
        <span className="legend-item"><span className="dot check-in-dot" aria-hidden="true" />{t('calendar.legend.checkIn')}</span>
        <IconButton icon="help_outline" label={t('calendar.legend.about')} onClick={() => setOpen(true)} />
      </div>
      <CenteredSheet isOpen={isOpen} title={t('calendar.guide.title')} onClose={() => setOpen(false)}>
        <div className="stack calendar-guide">
          <p><Trans i18nKey="calendar.guide.filled" components={{ strong: <strong /> }} /></p>
          <div className="flow-guide">
            {FLOW_SCALE.map(intensity => (
              <span key={intensity}>
                <span className={`flow-sample flow-${intensity}`} aria-hidden="true" />
                {t(`flow.${intensity}`)}
              </span>
            ))}
          </div>
          <p><Trans i18nKey="calendar.guide.dashed" components={{ strong: <strong /> }} /></p>
          <p><Trans i18nKey="calendar.guide.dot" components={{ strong: <strong /> }} /></p>
          <p><Trans i18nKey="calendar.guide.ring" components={{ strong: <strong /> }} /></p>
          <p className="supporting">{t('calendar.guide.keyboard')}</p>
        </div>
      </CenteredSheet>
    </>
  );
}
