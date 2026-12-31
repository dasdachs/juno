import { useState } from 'react';
import { format } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { CenteredSheet, Button, Select } from '../ui';

interface MonthPickerProps {
  year: number;
  month: number;
  onSelect: (year: number, month: number) => void;
  onClose: () => void;
}

export function MonthPicker({ year, month, onSelect, onClose }: MonthPickerProps) {
  const { t } = useTranslation();
  const [selectedYear, setYear] = useState(year);
  const [selectedMonth, setMonth] = useState(month);
  const currentYear = new Date().getFullYear();
  const firstYear = Math.min(currentYear - 10, year);
  const lastYear = Math.max(currentYear + 2, year);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);

  return (
    <CenteredSheet isOpen title={t('calendar.goToMonth')} onClose={onClose}>
      <form className="stack" onSubmit={(event) => {
        event.preventDefault();
        onSelect(selectedYear, selectedMonth);
      }}>
        <Select label={t('calendar.month')} value={selectedMonth} onChange={value => setMonth(Number(value))}>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i}>{format(new Date(year, i, 1), 'LLLL')}</option>
          ))}
        </Select>
        <Select label={t('calendar.year')} value={selectedYear} onChange={value => setYear(Number(value))}>
          {years.map(value => <option key={value} value={value}>{value}</option>)}
        </Select>
        <Button type="submit">{t('calendar.showMonth')}</Button>
      </form>
    </CenteredSheet>
  );
}
