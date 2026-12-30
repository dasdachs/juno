import { fireEvent, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { NoteLogForm } from './NoteLogForm';
import { PeriodLogForm } from './PeriodLogForm';
import { PeriodDayConflict } from '../../lib/errors';
import { fakeServices, flush, renderWithServices } from '../../test/fakeServices';

const onClose = vi.fn();
const props = { isOpen: true, onClose, date: new Date(2026, 0, 5).getTime() };
const content = () => screen.getByLabelText('Content');
const notes = () => screen.getByLabelText('Notes (optional)');

it.each([
  {
    name: 'a storage failure',
    form: <NoteLogForm {...props} />,
    field: content,
    fill: () => {},
    error: new Error('disk full'),
    message: "Couldn't save your note. Please try again.",
  },
  {
    name: 'a period day conflict',
    form: <PeriodLogForm {...props} />,
    field: notes,
    fill: () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add a note' }));
      fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
    },
    error: new PeriodDayConflict(),
    message: new PeriodDayConflict().message,
  },
])('keeps the draft and says why after $name', async ({ form, field, fill, error, message }) => {
  const add = vi.fn().mockRejectedValue(error);
  await renderWithServices(form, fakeServices({ records: { add } }).services);
  fill();
  fireEvent.change(field(), { target: { value: 'my draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await flush();

  expect(screen.getByRole('alert')).toHaveTextContent(message);
  expect(field()).toHaveValue('my draft');
  expect(onClose).not.toHaveBeenCalled();
});

it('keeps a choice that could not be saved on tap, and offers Save', async () => {
  const add = vi.fn().mockRejectedValue(new Error('disk full'));
  await renderWithServices(<PeriodLogForm {...props} />, fakeServices({ records: { add } }).services);
  fireEvent.click(screen.getByRole('button', { name: 'Medium' }));
  await flush();

  expect(screen.getByRole('alert')).toHaveTextContent("Couldn't save");
  expect(screen.getByRole('button', { name: 'Medium' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  expect(onClose).not.toHaveBeenCalled();
});
