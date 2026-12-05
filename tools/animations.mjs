// Re-encodes the README's two screen recordings to lighter files and compares one frame of each against its source.
//
//   node animations.mjs --from <dir> [--quality 75] [--gif] [--frames <dir>]
//
// <dir> holds the source recordings, fino-restaurant.gif and fino-pos.gif. They left the tree when the README moved
// to WebP; take them back from git: `git show c52ef24:assets/fino-restaurant.gif > <dir>/fino-restaurant.gif` (and
// the same for fino-pos.gif). Writes ../assets/fino-restaurant.webp and ../assets/fino-pos.webp (animated WebP at the
// given quality), or with --gif a GIF re-encoded to 128 colours. --frames writes the compared frame, source and
// result, as PNGs so a person can look at the text.
//
// The comparison is a number, not a judgement: the PSNR of the frame on screen halfway through, against the source's
// frame at the same moment (higher is closer;
// above ~35 dB small text usually reads the same). Whether the text is still clean is decided by looking at --frames.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(DIR, '..', 'assets');
const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const FROM = flag('--from');
const QUALITY = Number(flag('--quality') ?? 75);
const GIF = args.includes('--gif');
const FRAMES = flag('--frames');
if (!FROM) { console.error('usage: node animations.mjs --from <dir> [--quality 75] [--gif] [--frames <dir>]'); process.exit(2); }

/** PSNR in dB between two equally sized RGB rasters. */
function psnr(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; sum += d * d; }
  const mse = sum / a.length;
  return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
}

const frame = (file, page) => sharp(file, { page }).removeAlpha().raw().toBuffer({ resolveWithObject: true });

for (const name of ['fino-restaurant', 'fino-pos']) {
  const src = path.join(FROM, `${name}.gif`);
  const out = path.join(ASSETS, `${name}.${GIF ? 'gif' : 'webp'}`);
  const input = sharp(src, { animated: true });
  if (GIF) await input.gif({ colours: 128, effort: 10 }).toFile(out);
  else await input.webp({ quality: QUALITY, effort: 6 }).toFile(out);

  const meta = await sharp(src).metadata();
  const outMeta = await sharp(out).metadata();
  const pages = meta.pages ?? 1;
  const outPages = outMeta.pages ?? 1;
  // The encoder merges identical consecutive frames and lengthens their delay, so frame n of the source is not
  // frame n of the result: the comparison picks the frame on screen at the same moment in each.
  const total = (meta.delay ?? []).reduce((s, d) => s + d, 0);
  const at = (delays, t) => { let acc = 0; for (let i = 0; i < delays.length; i++) { acc += delays[i]; if (acc > t) return i; } return delays.length - 1; };
  const moment = Math.floor(total / 2);
  const srcPage = at(meta.delay ?? [0], moment);
  const outPage = at(outMeta.delay ?? [0], moment);
  const [a, b] = await Promise.all([frame(src, srcPage), frame(out, outPage)]);
  const db = psnr(a.data, b.data);
  if (FRAMES) {
    fs.mkdirSync(FRAMES, { recursive: true });
    await sharp(src, { page: srcPage }).png().toFile(path.join(FRAMES, `${name}-${moment}ms-source.png`));
    await sharp(out, { page: outPage }).png().toFile(path.join(FRAMES, `${name}-${moment}ms-${GIF ? 'gif128' : `webp${QUALITY}`}.png`));
  }
  const outTotal = (outMeta.delay ?? []).reduce((s, d) => s + d, 0);
  console.log(`${name}: ${fs.statSync(src).size} → ${fs.statSync(out).size} bytes (${path.basename(out)}), `
    + `${pages} → ${outPages} frames, ${total} → ${outTotal} ms, ${meta.width}×${meta.pageHeight ?? meta.height}, `
    + `at ${moment} ms (frame ${srcPage} vs ${outPage}) PSNR ${db.toFixed(1)} dB`);
}
