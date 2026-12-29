import { Notice } from '../ui';

/** Said before a vault exists, while the password can still be written down. */
export function NoRecoveryNotice() {
  return (
    <Notice tone="warning" title="Keep this password safe">
      Juno can't reset a forgotten password, and your data can't be opened without it. A password
      manager is a good place for it.
    </Notice>
  );
}
