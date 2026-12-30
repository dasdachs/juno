import { SOURCE_URL } from '../../lib/projectLinks';

/** Privacy reassurance under the form, plus the slow-creation hint for new vaults. */
export function UnlockFooter({ hasVault }: { hasVault: boolean }) {
  return (
    <footer className="center-align supporting stack tight">
      <p>Your data is encrypted locally on this device.</p>
      <p>We never see your password or data.</p>
      <p>
        <a className="link" href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
          View the source on GitHub
        </a>
      </p>
      {!hasVault && (
        <p className="small-text secondary-container small-padding small-round">
          ⏱️ Creating your vault takes ~30-45 seconds. Your password is being securely encrypted.
        </p>
      )}
    </footer>
  );
}
