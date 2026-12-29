import { expect, it, vi } from 'vitest';
import { formatLongDate, formatShortDate, inferDateFormatStyle, type DateFormatStyle } from './dateFormat';

it.each<[DateFormatStyle, string[], string, string]>([
  ['us', ['month', 'day', 'year'], 'August 6, 2026', '08/06/2026'],
  ['international', ['day', 'month', 'year'], '6 August 2026', '06/08/2026'],
  ['iso', ['year', 'month', 'day'], '2026-08-06', '2026-08-06'],
])('infers and formats the %s style', (style, order, long, short) => {
  const spy = vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts')
    .mockReturnValue(order.map((type) => ({ type, value: '1' })) as Intl.DateTimeFormatPart[]);
  expect(inferDateFormatStyle()).toBe(style);
  spy.mockRestore();
  const date = new Date(2026, 7, 6).getTime();
  expect(formatLongDate(date, style)).toBe(long);
  expect(formatShortDate(date, style)).toBe(short);
});
