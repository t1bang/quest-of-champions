// SPDX-License-Identifier: MIT
// Add a contributor's course in a local checkout. No network or publishing step.
import { readFileSync, writeFileSync, renameSync, statSync, unlinkSync, existsSync } from 'node:fs';
import { readCourse } from './engine.js';
const [input, id, credit] = process.argv.slice(2);
if (
  !input ||
  !/^COMM-[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(id) ||
  id.length > 40 ||
  !credit?.trim() ||
  credit.length > 140
)
  throw Error('Usage: node catalog.mjs file.json COMM-MY-COURSE "Source or author credit"');
const file = new URL('./courses/' + id + '.json', import.meta.url);
const index = new URL('./courses/index.json', import.meta.url);
const temp = new URL('./courses/index.' + process.pid + '.tmp', import.meta.url);
const rows = JSON.parse(readFileSync(index, 'utf8'));
if (existsSync(file) || rows.some((row) => row.id === id)) throw Error('This course ID is taken.');
if (statSync(input).size > 1024 * 1024) throw Error('File exceeds 1 MiB.');
const c = readCourse(JSON.parse(readFileSync(input, 'utf8')));
const metadata = {
  id,
  name: c.name,
  place: c.place,
  architect: c.architect,
  notes: ['Community course', credit.trim()],
};
const lines = (v) => JSON.stringify(v.holes.map((h) => h.line));
const routing = lines(c);
for (const row of rows.filter((r) => r.holes === c.holes.length)) {
  const existing = JSON.parse(
    readFileSync(new URL('./courses/' + row.id + '.json', import.meta.url), 'utf8'),
  );
  if (lines(existing) === routing) throw Error('Identical routing already in ' + row.id);
}
const encode = (v) => JSON.stringify(v) + '\n';
const raw = encode({ version: 1, ...metadata, ...c });
if (Buffer.byteLength(raw) > 1024 * 1024) throw Error('Encoded file exceeds 1 MiB.');
rows.push({ ...metadata, holes: c.holes.length, par: c.holes.reduce((n, h) => n + h.par, 0) });
writeFileSync(file, raw, { flag: 'wx' });
try {
  writeFileSync(temp, encode(rows), { flag: 'wx' });
  renameSync(temp, index);
} catch (e) {
  unlinkSync(file);
  throw e;
}
console.log(id + ' added to this checkout. Test it at ?course=' + id + ' and run the golf tests.');
