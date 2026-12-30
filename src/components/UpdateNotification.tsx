import { usePWAUpdate } from '../hooks/usePWAUpdate';
import { Button, Icon } from './ui';

/** Offers a downloaded update. "Later" hides it until the app is next opened. */
export function UpdateNotification() {
  const { isUpdateAvailable, isUpdating, applyUpdate, dismiss } = usePWAUpdate();

  if (!isUpdateAvailable) {
    return null;
  }

  return (
    <div className="snackbar active update-notification" role="status">
      <Icon name="system_update" />
      <div className="max">
        <div className="headline">Update ready</div>
        <div className="small-text">
          Save anything you are writing first. Juno reloads and may ask for your password.
        </div>
      </div>
      <Button variant="text" className="inverse-primary-text" onClick={dismiss} disabled={isUpdating}>
        Later
      </Button>
      <Button variant="text" className="inverse-primary-text" onClick={applyUpdate} disabled={isUpdating}>
        {isUpdating ? 'Updating...' : 'Update'}
      </Button>
    </div>
  );
}
