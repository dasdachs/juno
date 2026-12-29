import { useEffect, useState } from 'react';
import { addDays } from 'date-fns';
import { startOfDay } from '../lib/predictions';

/** Start of the current day; moves on at midnight and when the window is focused. */
export function useToday(): number {
  const [today, setToday] = useState(() => startOfDay(Date.now()));

  useEffect(() => {
    let timer: number | undefined;
    const refresh = () => {
      window.clearTimeout(timer);
      const now = Date.now();
      setToday(startOfDay(now));
      const nextDay = startOfDay(addDays(now, 1).getTime());
      timer = window.setTimeout(refresh, nextDay - now);
    };

    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return today;
}
