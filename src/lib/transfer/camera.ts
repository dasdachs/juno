const PROBLEMS: Record<string, string> = {
  NotAllowedError: 'Juno may not use the camera. Allow it in your browser or system settings, then try again.',
  NotFoundError: 'No camera was found. Use Restore a backup instead.',
  NotReadableError: 'Another app is using the camera. Close it, then try again.',
};

/** The rear camera where there is one. Rejects with a message fit to show. */
export async function openCamera(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('This browser cannot use the camera here. Use Restore a backup instead.');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
  } catch (error) {
    const name = (error as { name?: string } | null)?.name ?? '';
    throw new Error(PROBLEMS[name] ?? 'The camera could not be started. Try again.');
  }
}
