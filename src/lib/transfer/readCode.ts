import { prepareZXingModule, readBarcodes, type ReaderOptions } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

/** Full HD. More pixels cost time and add nothing at this code size. */
const MAX_SIZE = 1080;
const OPTIONS: ReaderOptions = { formats: ['QRCode'], maxNumberOfSymbols: 1 };

/** Load the reader from the app itself: by default it would come from a CDN. */
export async function prepareReader(): Promise<void> {
  try {
    await prepareZXingModule({ overrides: { locateFile: () => wasmUrl }, fireImmediately: true });
  } catch {
    throw new Error('The code reader could not be loaded. Close Juno, open it again and retry.');
  }
}

/** Text of the QR code in the middle square of the current video frame, if any. */
export async function readCode(video: HTMLVideoElement, canvas: HTMLCanvasElement): Promise<string | null> {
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
  const [code] = await readBarcodes(context.getImageData(0, 0, size, size), OPTIONS);
  return code?.text ?? null;
}
