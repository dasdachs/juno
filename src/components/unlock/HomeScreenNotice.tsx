import { isIosBrowserTab } from '../../lib/platform';
import { Notice } from '../ui';

/** Said before a vault exists: data started in an iOS browser tab stays behind in it. */
export function HomeScreenNotice() {
  if (!isIosBrowserTab()) return null;

  return (
    <Notice tone="warning" title="Add Juno to your Home Screen first">
      Tap Share, then Add to Home Screen, and continue from there. The Home Screen app
      cannot see data saved in this browser.
    </Notice>
  );
}
