import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { format, startOfYesterday } from 'date-fns';
import { DateFormatProvider } from '../contexts/DateFormatContext';
import { createVault, decryptCycleData, decryptUserProfile, initCrypto, lock } from '../lib/crypto';
import { clearAllData, db } from '../lib/db';
import { ProfileSetup } from './ProfileSetup';

vi.mock('../lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('../lib/dateFormat', async (importOriginal) => ({
  ...await importOriginal<typeof import('../lib/dateFormat')>(),
  inferDateFormatStyle: () => 'international',
}));

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const day = startOfYesterday();
const inputDate = format(day, 'yyyy-MM-dd');

function selectDate({ overrideCalendarPreferences = false } = {}) {
  const complete = vi.fn();
  render(<DateFormatProvider><ProfileSetup onComplete={complete} /></DateFormatProvider>);
  click('Get Started');
  click('Continue');
  click('Continue');
  click('Continue');
  const dateFormat = screen.getByRole('combobox', { name: 'Date format' });
  expect(dateFormat).toHaveValue('international');
  expect(screen.getByRole('button', { name: 'Monday' })).toHaveAttribute('aria-pressed', 'true');
  if (overrideCalendarPreferences) {
    click('Sunday');
    fireEvent.change(dateFormat, { target: { value: 'iso' } });
  }
  click('Continue');
  const field = screen.getByLabelText('Start date');
  fireEvent.change(field, { target: { value: inputDate } });
  return { complete, field };
}

describe('last period during profile setup', () => {
  beforeAll(async () => {
    await initCrypto();
    await clearAllData();
    await createVault('profile setup test password');
  });

  afterAll(async () => {
    lock();
    await clearAllData();
  });

  beforeEach(async () => {
    await db.userProfile.clear();
    await db.cycles.clear();
    await db.settings.clear();
  });

  it('displays and stores the selected calendar date at local midnight', async () => {
    const { field, complete } = selectDate();
    expect(field).toHaveValue(inputDate);
    click('Complete Setup');
    await waitFor(() => expect(complete).toHaveBeenCalledOnce());
    const cycles = (await db.cycles.toArray()).map(decryptCycleData);
    expect(cycles).toMatchObject([{ startDate: day.getTime(), cycleNumber: 1 }]);
  });

  it('previews and saves calendar preferences selected during setup', async () => {
    const { complete } = selectDate({ overrideCalendarPreferences: true });
    expect(screen.getByText(inputDate, { exact: true })).toBeVisible();
    click('Complete Setup');
    await waitFor(() => expect(complete).toHaveBeenCalledOnce());
    expect((await db.settings.get('primary'))?.dateFormat).toBe('iso');
    expect(decryptUserProfile((await db.userProfile.get('primary'))!).weekStartsOn).toBe(0);
  });

  it.each(['skip', 'clear'])('saves the profile without a cycle after selecting a date then choosing %s', async choice => {
    const { field, complete } = selectDate();
    if (choice === 'clear') fireEvent.change(field, { target: { value: '' } });
    click(choice === 'skip' ? 'Skip for now' : 'Complete Setup');
    await waitFor(() => expect(complete).toHaveBeenCalledOnce());
    expect(await db.cycles.count()).toBe(0);
    const profile = decryptUserProfile((await db.userProfile.get('primary'))!);
    expect(profile.weekStartsOn).toBe(1);
    expect(profile).not.toHaveProperty('lastPeriodStart');
  });

  it('rolls back a failed cycle write and retries with the original answers', async () => {
    const { field, complete } = selectDate();
    const fail = () => { throw new Error('Cycle write failed'); };
    db.cycles.hook('creating', fail);
    try {
      click('Complete Setup');
      expect(await screen.findByRole('alert')).toHaveTextContent(/try again/i);
    } finally {
      db.cycles.hook('creating').unsubscribe(fail);
    }
    expect(complete).not.toHaveBeenCalled();
    expect(await db.userProfile.count()).toBe(0);
    expect(await db.cycles.count()).toBe(0);
    expect(field).toHaveValue(inputDate);

    click('Complete Setup');
    await waitFor(() => expect(complete).toHaveBeenCalledOnce());
    expect(await db.cycles.count()).toBe(1);
    expect(decryptUserProfile((await db.userProfile.get('primary'))!).weekStartsOn).toBe(1);
  });
});
