import decodeQR from 'qr/decode.js';

const MAX_SIZE = 800;

/** Text of the QR code in the middle square of the current video frame, if any. */
export function readCode(video: HTMLVideoElement, canvas: HTMLCanvasElement): string | null {
  const side = Math.min(video.videoWidth, video.videoHeight);
  if (side === 0) return null;

  const size = Math.min(side, MAX_SIZE);
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;

  const left = (video.videoWidth - side) / 2;
  const top = (video.videoHeight - side) / 2;
  context.drawImage(video, left, top, side, side, 0, 0, size, size);
  try {
    return decodeQR(context.getImageData(0, 0, size, size));
  } catch {
    return null; // no readable code in this frame
  }
}
