// Two soft bell tones. The uncompressed asset plays offline through Windows.
import { writeFileSync } from "node:fs";
const rate = 24000,
  n = rate * 1.55;
const wav = Buffer.alloc(44 + 2 * n);
wav.write("RIFF");
wav.writeUInt32LE(36 + 2 * n, 4);
wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(rate, 24);
wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write("data", 36);
wav.writeUInt32LE(n * 2, 40);
function bell(t, hz) {
  if (t <= 0) return 0;
  const x = 2 * Math.PI * hz * t;
  return (
    Math.min(1, t / 0.018) *
    Math.exp(-4.2 * t) *
    (Math.sin(x) + 0.15 * Math.sin(2.01 * x))
  );
}
for (let i = 0; i < n; i++) {
  const t = i / rate;
  const amp = 7800 * (bell(t, 659.25) + bell(t - 0.255, 987.77));
  wav.writeInt16LE(Math.round(amp * Math.min(1, (n - i) / 600)), 44 + 2 * i);
}
writeFileSync(new URL("../src-tauri/chime.wav", import.meta.url), wav);
