import { t } from 'i18next';

/** Failures with advice of their own; their names are also the translation keys. */
const PROBLEMS = ['NotAllowedError', 'NotFoundError', 'NotReadableError'] as const;

/** The rear camera where there is one. Rejects with a message fit to show. */
export async function openCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error(t('errors.camera.unavailable'));
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
  } catch (error) {
    const problem = PROBLEMS.find((name) => name === (error as { name?: string } | null)?.name);
    throw new Error(t(`errors.camera.${problem ?? 'failed'}`));
  }
}
