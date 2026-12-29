import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import {
  inferDateFormatStyle,
  formatLongDate,
  formatShortDate,
  type DateFormatStyle,
} from '../lib/dateFormat';
import type { SettingsService } from '../services/types';

interface DateFormatContextValue {
  dateFormat: DateFormatStyle;
  setDateFormat: (style: DateFormatStyle) => Promise<void>;
  formatLong: (date: Date | number, withWeekday?: boolean) => string;
  formatShort: (date: Date | number) => string;
}

const DateFormatContext = createContext<DateFormatContextValue | null>(null);

interface DateFormatProviderProps {
  settings: SettingsService;
  children: ReactNode;
}

export function DateFormatProvider({ settings, children }: DateFormatProviderProps) {
  const [dateFormat, setDateFormatState] = useState(inferDateFormatStyle);

  useEffect(() => {
    settings.get().then((stored) => {
      if (stored.dateFormat) {
        setDateFormatState(stored.dateFormat);
      } else {
        const inferred = inferDateFormatStyle();
        setDateFormatState(inferred);
        void settings.update({ dateFormat: inferred });
      }
    });
  }, [settings]);

  const setDateFormat = useCallback(async (style: DateFormatStyle) => {
    setDateFormatState(style);
    await settings.update({ dateFormat: style });
  }, [settings]);

  const formatLong = useCallback(
    (date: Date | number, withWeekday = false) => formatLongDate(date, dateFormat, withWeekday),
    [dateFormat]
  );

  const formatShort = useCallback(
    (date: Date | number) => formatShortDate(date, dateFormat),
    [dateFormat]
  );

  return (
    <DateFormatContext.Provider value={{ dateFormat, setDateFormat, formatLong, formatShort }}>
      {children}
    </DateFormatContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDateFormat(): DateFormatContextValue {
  const context = useContext(DateFormatContext);
  if (!context) {
    throw new Error('useDateFormat must be used within a DateFormatProvider');
  }
  return context;
}
