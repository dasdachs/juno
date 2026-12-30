/** Where people can read the code and reach the developer. */
export const SOURCE_URL = 'https://github.com/dasdachs/juno';
export const NEW_ISSUE_URL = `${SOURCE_URL}/issues/new`;
export const RELEASES_URL = `${SOURCE_URL}/releases`;
export const FEEDBACK_EMAIL = 'developer@junoapp.dev';

/** Opens a draft that carries the app version and nothing else about the user. */
export function feedbackMailto(buildLabel: string): string {
  const subject = encodeURIComponent('[juno] App feedback');
  const body = encodeURIComponent(`\n\n---\nJuno: ${buildLabel}`);
  return `mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`;
}
