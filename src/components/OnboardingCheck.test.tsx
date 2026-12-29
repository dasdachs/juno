import { screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { OnboardingCheck } from './OnboardingCheck';
import { fakeServices, renderWithServices } from '../test/fakeServices';

it('shows an error, never the setup wizard, when the profile cannot be read', async () => {
  const get = vi.fn().mockRejectedValue(new Error('damaged'));
  const { services } = fakeServices({ profile: { get } });
  await renderWithServices(<OnboardingCheck>app</OnboardingCheck>, services);

  expect(screen.getByText('Your profile could not be read')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Get Started' })).not.toBeInTheDocument();
  expect(services.profile.save).not.toHaveBeenCalled();
});
