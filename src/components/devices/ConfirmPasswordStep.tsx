import { PasswordRevealField } from '../settings/PasswordRevealField';
import { Button, Notice } from '../ui';
import type { AddDeviceForm } from './useAddDevice';

/** Step 2: prove who is asking before any data is shown, even encrypted. */
export function ConfirmPasswordStep({ form, onCancel }: { form: AddDeviceForm; onCancel: () => void }) {
  return (
    <form onSubmit={form.onSubmit} className="stack">
      <p className="supporting">
        Enter your Juno password. It encrypts the copy, and you will need it on the new device.
      </p>
      <PasswordRevealField
        label="Password"
        placeholder="Enter password"
        value={form.password}
        onChange={form.setPassword}
        show={form.showPassword}
        onToggle={() => form.setShowPassword(!form.showPassword)}
        autoFocus
      />
      {form.error && <Notice tone="error">{form.error}</Notice>}
      <div className="button-row">
        <Button variant="text" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={!form.password || form.isPreparing}>
          {form.isPreparing ? 'Preparing...' : 'Show codes'}
        </Button>
      </div>
    </form>
  );
}
