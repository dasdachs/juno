import { Button } from '../ui';
import { QrCode } from './QrCode';

/** Step 1: get Juno running on the new device. Holds nothing private. */
export function OpenJunoStep({ onCancel, onNext }: { onCancel: () => void; onNext: () => void }) {
  const address = window.location.origin;

  return (
    <div className="stack">
      <p className="supporting">
        Scan this with your new device's camera app to open Juno there, or go to{' '}
        <span className="bold">{address}</span>
      </p>
      <QrCode text={address} label="Code with Juno's web address" />
      <ul className="supporting device-steps">
        <li>On an iPhone or iPad, add Juno to the Home Screen and open it from there.</li>
        <li>Choose "Set up from another device".</li>
      </ul>
      <div className="button-row">
        <Button variant="text" onClick={onCancel}>Cancel</Button>
        <Button onClick={onNext}>Next</Button>
      </div>
    </div>
  );
}
