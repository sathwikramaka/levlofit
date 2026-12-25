// Levlofit's two notification sounds, made from nothing but arithmetic (owner request 2026-12-25), so no licence is needed
// beyond this repository's.   node tools/sounds/make_sounds.mjs [folder for a test copy]
//
// One small tune in one voice, so people learn it as the coach's: home (D5), up (A5), and settling between the two
// (F#5), each gap a little longer than the last, like the ball that finds its level.
//   levlo_chime   coach messages, reminders and the rest timer: the tune, 1.1 s.
//   levlo_update  a new version: the same tune, then one higher D6 on top, 1.6 s.
//
// Why it sounds like this:
// - Struck and fading, like a wooden bar. Fading tones annoyed people less than flat ones (Applied Ergonomics 96, 2021, 103432).
// - Not fast, not high, clean overtones: fast, high and rough tones are heard as urgent (Edworthy and others, 1991).
// - The notes are 587 to 1175 Hz with an overtone two octaves up, so a small phone speaker can play them.
// - It starts softly (6 ms, no click), and is not louder than the sounds it replaces.
import fs from 'node:fs';

const RATE = 44100, D5 = 587.33, FS5 = 739.99, A5 = 880, D6 = 1174.66;

/** One struck bar: [start] s, [freq] Hz, [gain], [ring] s until the main tone has fallen to 37%. */
function bar(buf, start, freq, gain, ring) {
  // A marimba bar is tuned so its second tone lies two octaves up; the third is short and gives the wood.
  const tones = [[1, 1, ring], [2, 0.1, ring * 0.5], [4, 0.24, ring * 0.3], [9.8, 0.05, 0.018]];
  for (let i = 0, a = Math.round(start * RATE); a + i < buf.length; i++) {
    const t = i / RATE, rise = t < 0.006 ? 0.5 - 0.5 * Math.cos((Math.PI * t) / 0.006) : 1;
    let s = 0;
    for (const [k, g, d] of tones) if (freq * k < 12000) s += g * Math.exp(-t / d) * Math.sin(2 * Math.PI * freq * k * t);
    buf[a + i] += gain * rise * s;
  }
}

/** A little room, so the tune does not stop dead: a few soft, darker echoes. */
function room(dry) {
  const out = Float64Array.from(dry);
  for (const [ms, g] of [[23, 0.16], [37, 0.13], [53, 0.1], [79, 0.075], [113, 0.05], [151, 0.03]]) {
    let low = 0;
    for (let i = Math.round((ms * RATE) / 1000), j = 0; i < out.length; i++, j++) out[i] += g * (low += 0.3 * (dry[j] - low));
  }
  return out;
}

export function make(notes, seconds) {
  const dry = new Float64Array(Math.round(seconds * RATE));
  for (const n of notes) bar(dry, ...n);
  const wet = room(dry), fade = Math.round(0.25 * RATE);
  for (let i = 0; i < fade; i++) wet[wet.length - 1 - i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / fade);
  const scale = 10 ** (-3 / 20) / wet.reduce((m, x) => Math.max(m, Math.abs(x)), 0); // loudest point at -3 dBFS
  const wav = Buffer.alloc(44 + wet.length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + wet.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(wet.length * 2, 40);
  wet.forEach((x, i) => wav.writeInt16LE(Math.round(x * scale * 32767), 44 + i * 2));
  return wav;
}

const tune = [[0.01, D5, 0.8, 0.22], [0.15, A5, 0.72, 0.24], [0.33, FS5, 1, 0.34]];
const chime = make(tune, 1.1), update = make([...tune.slice(0, 2), [0.33, FS5, 0.85, 0.3], [0.56, D6, 0.8, 0.42], [0.56, D5, 0.35, 0.45]], 1.6);

const test = process.argv[2];
// The file names stay: an Android channel keeps its sound by name, so everyone gets the new one and keeps their own channel settings.
for (const f of test ? [`${test}/levlo_chime.wav`] : ['app/android/app/src/main/res/raw/levlo_chime.wav', 'app/assets/sounds/levlo_chime.wav', 'app/ios/Runner/levlo_chime.wav']) fs.writeFileSync(f, chime);
fs.writeFileSync(test ? `${test}/levlo_update.wav` : 'app/android/app/src/main/res/raw/levlo_update.wav', update);
