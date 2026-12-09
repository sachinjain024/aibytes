// The icon files brand-icons.mjs makes (AIB-173i): every favicon, the
// apple-touch icon and the extension PNGs, from components/brand/brandIcon.js.
// The committed files are checked offline; the script itself is run into a
// temp dir when Chrome is installed (it rasterises with headless Chrome).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { brandIconSvg } from '../components/brand/brandIcon.js';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const SCRIPT = fileURLToPath(new URL('./brand-icons.mjs', import.meta.url));
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WEB = join(ROOT, 'apps/web/public');
const EXT = join(ROOT, 'packages/design-system/assets/extension');

/** A PNG's width, height, colour type and first pixel's alpha (RGBA only). */
function png(buf) {
  assert.deepEqual([...buf.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'a PNG');
  let at = 8, ihdr, idat = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at), type = buf.toString('ascii', at + 4, at + 8), data = buf.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') ihdr = data;
    if (type === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  return { width: ihdr.readUInt32BE(0), height: ihdr.readUInt32BE(4), colour: ihdr[9], cornerAlpha: ihdr[9] === 6 ? raw[4] : 255 };
}

/** An ICO's frames: [{ size, png }]. Each frame is a PNG, as browsers since IE9 read them. */
function ico(buf) {
  assert.equal(buf.readUInt16LE(0), 0, 'reserved');
  assert.equal(buf.readUInt16LE(2), 1, 'an icon, not a cursor');
  const frames = [];
  for (let i = 0; i < buf.readUInt16LE(4); i++) {
    const e = 6 + i * 16;
    const size = buf[e] || 256, bytes = buf.readUInt32LE(e + 8), offset = buf.readUInt32LE(e + 12);
    frames.push({ size, listed: [buf[e], buf[e + 1]], png: png(buf.subarray(offset, offset + bytes)) });
  }
  return frames;
}

/** Checks one output tree: web/ files and extension/ PNGs. */
function checkTree(web, ext) {
  assert.equal(readFileSync(join(web, 'favicon.svg'), 'utf8'), brandIconSvg({ size: 32, variant: 'small' }) + '\n',
    'favicon.svg is the small form, as browsers draw it at 16 and 32');

  const frames = ico(readFileSync(join(web, 'favicon.ico')));
  assert.deepEqual(frames.map((f) => f.size), [16, 32, 48]);
  for (const f of frames) {
    assert.deepEqual([f.png.width, f.png.height], [f.size, f.size], `ico ${f.size}px frame`);
    assert.deepEqual(f.listed, [f.size, f.size]);
  }

  const touch = png(readFileSync(join(web, 'apple-touch-icon.png')));
  assert.deepEqual([touch.width, touch.height], [180, 180], 'apple-touch-icon is 180px');
  assert.equal(touch.cornerAlpha, 255, 'opaque: iOS fills transparency with black');

  for (const size of [16, 32, 48, 128]) {
    const icon = png(readFileSync(join(ext, `icon-${size}.png`)));
    assert.deepEqual([icon.width, icon.height], [size, size], `icon-${size}.png`);
    assert.equal(icon.colour, 6, `icon-${size}.png is RGBA`);
    assert.equal(icon.cornerAlpha, 0, `icon-${size}.png is transparent outside the tile`);
  }
}

test('the committed icons are the brand icon at every size the site and the extension use', () => {
  checkTree(WEB, EXT);
});

test('the script writes every file at its size from the one source', { skip: !existsSync(CHROME) && 'Chrome is not installed' }, async () => {
  const out = await mkdtemp(join(tmpdir(), 'aibytes-brand-icons-'));
  try {
    const files = ['web/favicon.svg', 'web/favicon.ico', 'web/apple-touch-icon.png', ...[16, 32, 48, 128].map((s) => `extension/icon-${s}.png`)];
    execFileSync(process.execPath, [SCRIPT, '--out', out], { stdio: 'pipe', timeout: 60000 });
    checkTree(join(out, 'web'), join(out, 'extension'));
    const first = files.map((f) => readFileSync(join(out, f)));
    // Deterministic: a second run writes the same bytes.
    execFileSync(process.execPath, [SCRIPT, '--out', out], { stdio: 'pipe', timeout: 60000 });
    files.forEach((f, i) => assert.ok(readFileSync(join(out, f)).equals(first[i]), `${f} is the same on a second run`));
    // And the same as the committed files, so they cannot have drifted from brandIcon.js.
    // (A different Chrome version may rasterise differently; then rerun the script and commit.)
    const committed = { web: WEB, extension: EXT };
    files.forEach((f, i) => {
      const [dir, name] = f.split('/');
      assert.ok(readFileSync(join(committed[dir], name)).equals(first[i]), `${f} matches the committed file; rerun brand-icons.mjs`);
    });
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

/** Runs the script with CHROME pointed at a browser that cannot start, into temp dirs; returns its result and any profile it left. */
async function runWithBrokenChrome(chrome) {
  const tmp = await mkdtemp(join(tmpdir(), 'aibytes-brand-icons-test-'));
  try {
    const result = spawnSync(process.execPath, [SCRIPT, '--out', join(tmp, 'out')], {
      env: { ...process.env, CHROME: chrome, TMPDIR: tmp }, encoding: 'utf8', timeout: 30000,
    });
    const leftovers = readdirSync(tmp).filter((f) => f.startsWith('aibytes-brand-icons-'));
    return { ...result, leftovers };
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

test('with no Chrome at CHROME it exits non-zero, says to set CHROME, and leaves no profile', async () => {
  const run = await runWithBrokenChrome('/nonexistent/chrome');
  assert.equal(run.error, undefined, 'the script finishes (no hang)');
  assert.notEqual(run.status, 0);
  assert.notEqual(run.status, 13, 'not an unsettled top-level await');
  assert.match(run.stderr, /Is Chrome at \/nonexistent\/chrome\? Set CHROME\./);
  assert.deepEqual(run.leftovers, [], 'the temp profile is removed');
});

test('when Chrome exits at once it exits non-zero, says to set CHROME, and leaves no profile', { skip: !existsSync('/usr/bin/false') && 'no /usr/bin/false' }, async () => {
  const run = await runWithBrokenChrome('/usr/bin/false');
  assert.equal(run.error, undefined, 'the script finishes (no hang)');
  assert.notEqual(run.status, 0);
  assert.notEqual(run.status, 13, 'not an unsettled top-level await');
  assert.match(run.stderr, /Is Chrome at \/usr\/bin\/false\? Set CHROME\./);
  assert.deepEqual(run.leftovers, [], 'the temp profile is removed');
});
