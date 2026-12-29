import { useMemo } from 'react';
import encodeQR from 'qr';

/** Clear space scanners need around a code, in modules. */
const QUIET_ZONE = 4;

function toPath(modules: boolean[][]): string {
  return modules
    .flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
}

/** A QR code as inline SVG, dark on light in both colour schemes. */
export function QrCode({ text, label }: { text: string; label: string }) {
  const { size, path } = useMemo(() => {
    const modules = encodeQR(text, 'raw', { ecc: 'low', border: QUIET_ZONE });
    return { size: modules.length, path: toPath(modules) };
  }, [text]);

  return (
    <svg className="qr-code" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <path d={path} />
    </svg>
  );
}
