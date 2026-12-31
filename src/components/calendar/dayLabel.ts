import type { TFunction } from 'i18next';
import type { DayData } from '../../lib/types';

type FormatLong = (date: Date, withWeekday?: boolean) => string;

/** Everything a screen reader needs to know about this day, as one sentence. */
export function buildDayLabel(day: DayData, formatLong: FormatLong, t: TFunction): string {
  const parts: string[] = [formatLong(day.date, true)];

  if (day.isToday) parts.push(t('calendar.dayLabel.today'));

  if (day.isPeriod) {
    parts.push(
      day.flowIntensity
        ? t('calendar.dayLabel.periodLoggedWithFlow', { flow: t(`flow.${day.flowIntensity}`) })
        : t('calendar.dayLabel.periodLogged')
    );
  } else if (day.isPredictedPeriod) {
    parts.push(t('calendar.dayLabel.predictedPeriod'));
  }

  if (day.suppliedStart) parts.push(t('calendar.dayLabel.periodStart'));
  if (day.cycleDay) parts.push(t('calendar.dayLabel.cycleDay', { day: day.cycleDay }));

  const logged = [
    day.hasSymptoms && t('calendar.dayLabel.symptoms'),
    day.hasMood && t('calendar.dayLabel.mood'),
    day.hasIntimacy && t('calendar.dayLabel.intimacy'),
    day.hasNote && t('calendar.dayLabel.note'),
  ].filter(Boolean) as string[];

  if (logged.length > 0) parts.push(t('calendar.dayLabel.logged', { entries: logged.join(', ') }));

  return parts.join(', ');
}
