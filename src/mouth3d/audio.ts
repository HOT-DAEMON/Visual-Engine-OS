/**
 * Enveloppe d'énergie d'un WAV PCM 16 bits : module l'amplitude de la mâchoire dans `animate(base, phones, fps, envelope)`.
 * Les PHONÈMES viennent d'un aligneur forcé (p. ex. MFA) : on ne les devine pas depuis le signal.
 */
export function envelopeFromWav(wav: Uint8Array, windowSec = 0.04): (t: number) => number {
  const d = new DataView(wav.buffer, wav.byteOffset, wav.byteLength), tag = (o: number): string => String.fromCharCode(...wav.subarray(o, o + 4));
  if (wav.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('WAV attendu (RIFF/WAVE)');
  let o = 12, rate = 0, channels = 1, bits = 0, data = -1, size = 0;
  while (o + 8 <= wav.length) {
    const id = tag(o), n = d.getUint32(o + 4, true);
    if (id === 'fmt ') { channels = d.getUint16(o + 10, true); rate = d.getUint32(o + 12, true); bits = d.getUint16(o + 22, true); }
    if (id === 'data') { data = o + 8; size = Math.min(n, wav.length - o - 8); }
    o += 8 + n + (n % 2);
  }
  if (data < 0 || bits !== 16 || !rate || !channels) throw new Error('WAV PCM 16 bits requis');
  const step = Math.max(1, Math.round(rate * windowSec)), total = Math.floor(size / (2 * channels)), rms: number[] = [];
  for (let s = 0; s < total; s += step) {
    let sum = 0, n = 0;
    for (let i = s; i < Math.min(total, s + step); i++, n++) { const x = d.getInt16(data + 2 * channels * i, true) / 32768; sum += x * x; }
    rms.push(Math.sqrt(sum / Math.max(1, n)));
  }
  const peak = Math.max(1e-6, ...rms);
  return (t) => { const k = Math.max(0, t / windowSec - 0.5), i = Math.min(rms.length - 1, Math.floor(k)), j = Math.min(rms.length - 1, i + 1); return rms.length ? (rms[i]! + (rms[j]! - rms[i]!) * Math.min(1, k - i)) / peak : 0; };
}
