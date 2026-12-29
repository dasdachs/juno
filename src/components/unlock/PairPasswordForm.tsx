import { PasswordRevealField } from '../settings/PasswordRevealField';
import { Button, Notice } from '../ui';
import { BusyLabel } from './BusyLabel';
import type { Pairing } from './usePairDevice';

/** Everything has arrived; the other device's password opens it. */
export function PairPasswordForm({ pairing }: { pairing: Pairing }) {
  const { password, isLoading, error } = pairing;

  return (
    <form onSubmit={pairing.onSubmit} className="stack">
      <Notice tone="success" title="Data received">
        Enter the password you use on your other device. It will unlock Juno here too.
      </Notice>
      <PasswordRevealField
        label="Password"
        placeholder="Password from your other device"
        value={password}
        onChange={pairing.setPassword}
        show={pairing.showPassword}
        onToggle={() => pairing.setShowPassword(!pairing.showPassword)}
        autoFocus
      />
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={!password || isLoading} fullWidth>
        {isLoading ? <BusyLabel>Setting up...</BusyLabel> : 'Set up this device'}
      </Button>
    </form>
  );
}
