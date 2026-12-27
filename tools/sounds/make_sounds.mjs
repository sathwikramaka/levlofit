// Levlofit's two notification sounds, made from nothing but arithmetic (owner request 2026-12-25), so no licence is needed
// beyond this repository's.   node tools/sounds/make_sounds.mjs [folder for a test copy]
//
// "Breath", the pair the owner picked by ear on 2026-12-25 out of seven: notes that swell in like a breath before a lift.
//   levlo_chime   coach messages, reminders and the rest timer: A4, D5, F#5, 1.35 s.
//   levlo_update  a new version: the same notes, then one step higher to A5, 1.8 s.
// Turned down: struck wood ("too smooth" for the app), and drums with claps (irritating).
//
// Why it sounds like this:
// - Almost nothing between 2500 and 5500 Hz, where sounds were rated most unpleasant (doi 10.1121/1.3006380).
// - Every note is a whole-number ratio of one home note and has clean overtones: listeners preferred harmonic sounds without
//   beats (doi 10.1016/j.cub.2010.04.019).
// - It fades away: fading tones annoyed people less than flat ones (doi 10.1016/j.apergo.2021.103432).
// - The slow start (85 ms) and the rising line are our own choice, not a study's finding.
import fs from 'node:fs';

const RATE = 44100, HOME = 294;
const A4 = HOME * 1.5, D5 = HOME * 2, FS5 = HOME * 2.5, A5 = HOME * 3;

/** One held note: [at] s, [freq] Hz, [gain], [ring] s until it has fallen to 37%. */
function breath(buf, at, freq, gain, ring) {
  for (let i = 0, start = Math.round(at * RATE); start + i < buf.length; i++) {
    const t = i / RATE;
    let x = 0;
    for (const [k, level, share] of [[1, 1, 1], [2, 0.2, 0.8], [3, 0.07, 0.6]]) if (freq * k < 2600) x += level * Math.exp(-t / (ring * share)) * Math.sin(2 * Math.PI * freq * k * t);
    buf[start + i] += gain * swell(t, 0.085) * x;
  }
}
const swell = (t, s) => (t < s ? 0.5 - 0.5 * Math.cos((Math.PI * t) / s) : 1);

/** A small soft room: 0.35 s of dark noise that dies away. The seed is fixed, so every run makes the same file. */
const room = (() => {
  let seed = 11, a = 0, b = 0;
  const noise = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff - 1;
  const ir = new Float64Array(Math.round(0.35 * RATE));
  for (let i = 0; i < ir.length; i++) {
    a += 0.12 * (noise() - a);
    b += 0.25 * (a - b);
    ir[i] = b * Math.exp(-i / RATE / 0.09) * swell(i / RATE, 0.012);
  }
  const energy = Math.sqrt(ir.reduce((s, x) => s + x * x, 0));
  return ir.map((x) => x / energy);
})();

/** [peak]: the loudest point, set so both sounds measure -14 LUFS at their loudest, a little under the sounds they replace. */
function make(notes, seconds, peak) {
  const dry = new Float64Array(Math.round(seconds * RATE));
  for (const n of notes) breath(dry, ...n);
  const wet = Float64Array.from(dry), fade = Math.round(0.35 * RATE);
  for (let j = 0; j < room.length; j += 2) for (let i = j; i < wet.length; i++) wet[i] += room[j] * 0.32 * dry[i - j];
  for (let i = 0; i < fade; i++) wet[wet.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fade);
  const scale = peak / wet.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const wav = Buffer.alloc(44 + wet.length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + wet.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(wet.length * 2, 40);
  wet.forEach((x, i) => wav.writeInt16LE(Math.round(x * scale * 32767), 44 + i * 2));
  return wav;
}

const chime = make([[0.01, A4, 0.7, 0.4], [0.17, D5, 0.7, 0.42], [0.36, FS5, 0.75, 0.42]], 1.35, 0.7 * 10 ** ((-14 + 12) / 20));
const update = make([[0.01, A4, 0.62, 0.4], [0.17, D5, 0.62, 0.42], [0.36, FS5, 0.62, 0.45], [0.6, A5, 0.7, 0.5], [0.6, D5, 0.35, 0.5]], 1.8, 0.7 * 10 ** ((-14 + 12.9) / 20));

const test = process.argv[2];
// The file names stay: an Android channel keeps its sound by name, so everyone gets the new one and keeps their own channel settings.
for (const f of test ? [`${test}/levlo_chime.wav`] : ['app/android/app/src/main/res/raw/levlo_chime.wav', 'app/assets/sounds/levlo_chime.wav', 'app/ios/Runner/levlo_chime.wav']) fs.writeFileSync(f, chime);
fs.writeFileSync(test ? `${test}/levlo_update.wav` : 'app/android/app/src/main/res/raw/levlo_update.wav', update);
