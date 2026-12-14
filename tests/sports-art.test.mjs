import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { texture } from '../physics/sports-art.js';

test('sports prints and in-game materials ship as compact WebPs', async () => {
  let bytes = 0;
  for (const id of ['hockey', 'bowling', 'pool', 'carbon', 'marble', 'walnut']) {
    const data = await readFile(new URL('../assets/sports/' + id + '.webp', import.meta.url));
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', id);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', id);
    assert.equal(data.readUInt32LE(4) + 8, data.length, id);
    bytes += data.length;
  }
  assert.ok(bytes < 1024 * 1024, 'keep the six new images under 1 MiB combined');
});

test('a table can paint immediately, share one decode across orientations and keep fallback art on error', async (t) => {
  let decodes = 0;
  const original = globalThis.Image;
  t.after(() => {
    if (original) globalThis.Image = original;
    else delete globalThis.Image;
  });
  globalThis.Image = class {
    async decode() {
      decodes++;
      if (this.src.endsWith('missing.webp')) throw Error('no connection');
    }
  };
  const paints = [];
  texture('walnut', (img) => paints.push(img));
  texture('walnut', (img) => paints.push(img));
  texture('missing', (img) => paints.push(img));
  assert.equal(paints.length, 0);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(decodes, 2);
  assert.equal(paints.length, 2);
  assert.equal(paints[0], paints[1]);
  assert.match(paints[0].src, /\/assets\/sports\/walnut\.webp$/);
});
