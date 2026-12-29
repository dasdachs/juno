import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function Crash(): never {
  throw new Error('boom');
}

it('shows the fallback when a screen crashes', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<ErrorBoundary><Crash /></ErrorBoundary>);
  expect(screen.getByText('Something went wrong')).toBeInTheDocument();
});
