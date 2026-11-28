import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const root = fileURLToPath(new URL('../../../../../../', import.meta.url));
const runtime = createRequire(path.join(root, 'resources/js/build/package.json'));
const sharp = runtime('sharp');

/** Original, synthesized ambient phrase. No recording or melody is taken from the reference. */
const rate = 16000, seconds = 16, pcm = Buffer.alloc(rate * seconds * 2);
const notes = [329.6276, 391.9954, 493.8833, 659.2551, 587.3295, 493.8833, 440, 391.9954];
for (let index = 0; index < rate * seconds; index++) {
  const t = index / rate, beat = t % 2, frequency = notes[Math.floor(t / 2)];
  const envelope = Math.min(1, beat / .04) * Math.exp(-beat * 1.8) * Math.min(1, (seconds - t) / .6);
  const sample = (Math.sin(t * frequency * Math.PI * 2) + .25 * Math.sin(t * frequency * 4 * Math.PI)) * envelope * .14;
  pcm.writeInt16LE(Math.round(sample * 32767), index * 2);
}
const wav = Buffer.alloc(44);
wav.write('RIFF'); wav.writeUInt32LE(36 + pcm.length, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(pcm.length, 40);
fs.writeFileSync(path.join(source, 'public/audio/rouge-nocturne.wav'), Buffer.concat([wav, pcm]));

// A lossy WebP contains a VP8 keyframe. Package original photo frames in a finite WebM segment.
// Specifications: developers.google.com/speed/webp/docs/riff_container; webmproject.org/docs/container/.
function size(value) {
  let bytes = 1;
  while (value >= 2 ** (7 * bytes) - 1) bytes++;
  const result = Buffer.alloc(bytes); let number = value;
  for (let i = bytes - 1; i >= 0; i--) { result[i] = number % 256; number = Math.floor(number / 256); }
  result[0] |= 1 << (8 - bytes); return result;
}
const element = (id, value) => Buffer.concat([Buffer.from(id, 'hex'), size(value.length), value]);
const uint = value => { const bytes = Math.max(1, Math.ceil(Math.log2(value + 1) / 8)); const b = Buffer.alloc(bytes); b.writeUIntBE(value, 0, bytes); return b; };
const integer = (id, value) => element(id, uint(value));
const string = (id, value) => element(id, Buffer.from(value));
const master = (id, children) => element(id, Buffer.concat(children));
const width = 480, height = 600, frames = [];
for (let i = 0; i < 24; i++) {
  const file = i < 12 ? 'rouge-demo-couple-v1.webp' : 'rouge-demo-walk-v1.webp';
  const input = path.join(source, 'public/images', file), zoom = 1 + (i % 12) * .006;
  const w = Math.round(width * zoom), h = Math.round(height * zoom);
  const image = await sharp(input).resize(w, h).extract({left:Math.floor((w-width)/2),top:Math.floor((h-height)/2),width,height}).removeAlpha().webp({quality:66}).toBuffer();
  let vp8;
  for (let p = 12; p + 8 <= image.length;) {
    const length = image.readUInt32LE(p + 4);
    if (image.toString('ascii', p, p + 4) === 'VP8 ') { vp8 = image.subarray(p + 8, p + 8 + length); break; }
    p += 8 + length + (length % 2);
  }
  if (!vp8) throw Error('Expected an original VP8 keyframe');
  const header = Buffer.from([0x81, 0, 0, 0x80]); header.writeInt16BE(i * 250, 1);
  frames.push(element('A3', Buffer.concat([header, vp8])));
}
const duration = Buffer.alloc(8); duration.writeDoubleBE(6000);
const ebml = master('1A45DFA3', [integer('4286',1),integer('42F7',1),integer('42F2',4),integer('42F3',8),string('4282','webm'),integer('4287',2),integer('4285',2)]);
const info = master('1549A966', [integer('2AD7B1',1000000),string('4D80','Rimba'),string('5741','Rimba'),element('4489',duration)]);
const track = master('1654AE6B', [master('AE',[integer('D7',1),integer('73C5',1),integer('83',1),string('86','V_VP8'),integer('23E383',250000000),master('E0',[integer('B0',width),integer('BA',height)])])]);
const cluster = master('1F43B675', [integer('E7',0),...frames]);
fs.writeFileSync(path.join(source, 'public/video/rouge-memories.webm'), Buffer.concat([ebml, master('18538067',[info,track,cluster])]));
console.log('Original demo media built: 16-second WAV and 6-second VP8/WebM photo film.');
