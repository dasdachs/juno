export type SetupMode = 'create' | 'restore' | 'pair';

const INSTRUCTION: Record<SetupMode | 'unlock', string> = {
  unlock: 'Enter your password to unlock your vault',
  create: 'Create a password to secure your health data',
  restore: 'Bring your data back from a backup file',
  pair: 'Copy your data from another device',
};

/** App mark, name and the one-line instruction above the password form. */
export function UnlockIntro({ mode }: { mode: SetupMode | 'unlock' }) {
  return (
    <header className="center-align stack tight">
      <h1 className="h4 unlock-logo"><span>Juno</span></h1>
      <p className="muted">{INSTRUCTION[mode]}</p>
    </header>
  );
}
