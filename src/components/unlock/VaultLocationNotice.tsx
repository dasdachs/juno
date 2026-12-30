import { isIos, isIosBrowserTab } from '../../lib/platform';
import { Notice } from '../ui';

/** On iOS the browser and the Home Screen app each have their own vault. Say so before it hurts. */
export function VaultLocationNotice({ hasVault }: { hasVault: boolean }) {
  if (!isIos()) return null;

  if (!isIosBrowserTab()) {
    return hasVault ? null : (
      <Notice title="Used Juno in your browser before?">
        That vault is still there, but this app cannot see it. Open Juno in the browser, go to
        Settings, then Export Data, and choose "Restore a backup" here.
      </Notice>
    );
  }
  return hasVault ? (
    <Notice tone="warning" title="This vault stays in this browser">
      The Home Screen app cannot see it. To move it, unlock, go to Settings, then Export Data,
      and restore that file in the Home Screen app.
    </Notice>
  ) : (
    <Notice tone="warning" title="Add Juno to your Home Screen first">
      Tap Share, then Add to Home Screen, and continue from there. The Home Screen app cannot
      see data saved in this browser.
    </Notice>
  );
}
