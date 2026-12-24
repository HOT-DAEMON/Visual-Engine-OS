import { crc32, deflateSync } from 'node:zlib';

/** PNG animé (APNG) à partir d'images RGBA de même taille : preuve d'animation lisible dans un navigateur, sans dépendance. */
export function encodeApng(width: number, height: number, frames: readonly Uint8ClampedArray[], fps: number): Buffer {
  const chunk = (type: string, data: Buffer): Buffer => { const body = Buffer.concat([Buffer.from(type, 'ascii'), data]), head = Buffer.alloc(4), tail = Buffer.alloc(4); head.writeUInt32BE(data.length); tail.writeUInt32BE(crc32(body) >>> 0); return Buffer.concat([head, body, tail]); };
  const u32 = (...v: number[]): Buffer => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32BE(x, 4 * i)); return b; };
  const ihdr = Buffer.concat([u32(width, height), Buffer.from([8, 6, 0, 0, 0])]);
  const out: Buffer[] = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('acTL', u32(frames.length, 0))];
  let seq = 0;
  frames.forEach((f, i) => {
    const raw = Buffer.alloc((width * 4 + 1) * height);
    for (let y = 0; y < height; y++) Buffer.from(f.buffer, f.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
    const delay = Buffer.alloc(6); delay.writeUInt16BE(1, 0); delay.writeUInt16BE(fps, 2);
    out.push(chunk('fcTL', Buffer.concat([u32(seq++, width, height, 0, 0), delay])));
    const z = deflateSync(raw, { level: 9 });
    out.push(i === 0 ? chunk('IDAT', z) : chunk('fdAT', Buffer.concat([u32(seq++), z])));
  });
  out.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(out);
}
