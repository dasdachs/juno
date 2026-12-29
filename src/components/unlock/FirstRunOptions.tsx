import { Button } from '../ui';
import type { SetupMode } from './UnlockIntro';

/** Ways to start with existing data instead of an empty vault. */
export function FirstRunOptions({ onChoose }: { onChoose: (mode: SetupMode) => void }) {
  return (
    <div className="stack tight">
      <Button variant="text" icon="qr_code_scanner" fullWidth onClick={() => onChoose('pair')}>
        Set up from another device
      </Button>
      <Button variant="text" icon="upload" fullWidth onClick={() => onChoose('restore')}>
        Restore a backup
      </Button>
    </div>
  );
}
