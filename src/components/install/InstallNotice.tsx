import { useEffect, useState } from 'react';
import { useServices } from '../../services/ServicesContext';
import type { InstallOption } from '../../services/types';
import { Button, IconButton, Notice } from '../ui';

const HOW_TO: Record<Exclude<InstallOption, 'none'>, string> = {
  dialog: 'It opens from your Home Screen and can stay unlocked.',
  'browser-menu':
    'Open the browser menu and choose Install or Add to Home screen. Juno can then stay unlocked.',
  'ios-share':
    'The app cannot see data saved in this browser. In Settings, export your data first. Then tap Share, Add to Home Screen, and choose "Restore a backup" in the app.',
};

/** Suggests installing Juno, in the way this browser allows. Closing it is final. */
export function InstallNotice() {
  const { install } = useServices();
  const [option, setOption] = useState<InstallOption>('none');

  useEffect(() => install.observe(setOption), [install]);

  if (option === 'none') return null;

  return (
    <div className="install-notice">
      <Notice icon="install_mobile" title="Install Juno as an app">
        <p>{HOW_TO[option]}</p>
        {option === 'dialog' && (
          <Button variant="text" onClick={() => void install.install().catch(() => {})}>
            Install
          </Button>
        )}
      </Notice>
      <IconButton icon="close" label="Close install suggestion" onClick={install.dismiss} />
    </div>
  );
}
