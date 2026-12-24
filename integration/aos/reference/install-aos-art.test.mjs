import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { installAosArt } from '../../unit-art/install-aos-art.mjs';

// Solid white lossless WebPs, 240 and 940 pixels square.
const thumbnail = Buffer.from(
  'UklGRiQAAABXRUJQVlA4TBgAAAAv78A7AAfQ//73v/8BAEX6/58i+p/6/wM=',
  'base64'
);
const full = Buffer.from(
  'UklGRkoAAABXRUJQVlA4TD0AAAAvq8PqAAfQ//73v/8BIUHi//U2Ivqf8Z///Oc///nPf/7zn//85z//+c9//vOf//znP//5z3/+85///D8MAA==',
  'base64'
);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const writeJson = (file, value) => writeFileSync(file, JSON.stringify(value));

function pack(t) {
  const directory = mkdtempSync(join(tmpdir(), 'aos-art-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const root = pathToFileURL(directory + '/');
  const artRoot = new URL('art/', root);
  const outputRoot = new URL('published/', root);
  const photo = {
    source: 'https://example.com/gallery',
    original: 'https://example.com/photo.webp',
    label: 'Example',
    width: 940,
    height: 940,
    originalSha256: hash(full),
    sha256: hash(full),
    thumbnailSha256: hash(thumbnail)
  };
  const manifest = {
    photos: { sample: photo },
    factions: { A: { id: 'sample' } },
    units: { 'A/Example': { id: 'sample' } },
    options: { '*/manifestationLore/Test': { id: 'sample', representative: true } }
  };
  writeJson(new URL('catalogue.json', root), {
    factions: [{ name: 'A', units: [{ name: 'Example' }] }]
  });
  writeJson(new URL('options.json', root), {
    options: [{ faction: '*', field: 'manifestationLore', name: 'Test' }]
  });
  const install = () => installAosArt({ artRoot, outputRoot, catalogueRoot: root });
  function create() {
    mkdirSync(new URL('thumbs/', artRoot), { recursive: true });
    mkdirSync(new URL('large/', artRoot));
    writeFileSync(new URL('thumbs/sample.webp', artRoot), thumbnail);
    writeFileSync(new URL('large/sample.webp', artRoot), full);
    writeJson(new URL('catalogue.json', artRoot), manifest);
  }
  return { create, install, artRoot, outputRoot, manifest };
}

test('omits missing private art and rejects a partial installation', (t) => {
  const p = pack(t);
  p.install();
  assert.equal(existsSync(p.outputRoot), false);
  mkdirSync(p.artRoot);
  writeJson(new URL('catalogue.json', p.artRoot), {});
  assert.throws(p.install, /Incomplete AoS art pack/);
});

test('publishes both sizes and keeps private source metadata out of the runtime manifest', (t) => {
  const p = pack(t);
  p.create();
  p.install();
  assert.deepEqual(readFileSync(new URL('thumbs/sample.webp', p.outputRoot)), thumbnail);
  assert.deepEqual(readFileSync(new URL('large/sample.webp', p.outputRoot)), full);
  const runtime = JSON.parse(readFileSync(new URL('runtime.json', p.artRoot), 'utf8'));
  assert.deepEqual(runtime, {
    ...p.manifest,
    photos: {
      sample: {
        label: 'Example',
        source: 'https://example.com/gallery',
        width: 940,
        height: 940
      }
    }
  });
});

for (const [label, change, pattern] of [
  ['missing unit', (p) => delete p.manifest.units['A/Example'], /Missing or invalid/],
  ['missing shared lore', (p) => (p.manifest.options = {}), /Missing or invalid/],
  ['unsafe ID', (p) => (p.manifest.units['A/Example'].id = '../sample'), /Missing or invalid/],
  ['unknown key', (p) => (p.manifest.factions.Other = { id: 'sample' }), /Unknown AoS art key/],
  [
    'insecure source',
    (p) => (p.manifest.photos.sample.source = 'http://example.com'),
    /provenance/
  ],
  [
    'corrupt digest',
    (p) => (p.manifest.photos.sample.sha256 = hash(thumbnail)),
    /bytes or dimensions/
  ],
  ['wrong dimensions', (p) => (p.manifest.photos.sample.width = 941), /bytes or dimensions/],
  ['missing thumbnail', (p) => rmSync(new URL('thumbs/sample.webp', p.artRoot)), /mismatch/],
  [
    'invalid bytes',
    (p) => writeFileSync(new URL('large/sample.webp', p.artRoot), 'invalid'),
    /Invalid AoS WebP/
  ],
  [
    'unexpected file',
    (p) => writeFileSync(new URL('thumbs/unsafe.txt', p.artRoot), 'extra'),
    /Invalid AoS art file/
  ]
]) {
  test('rejects ' + label, (t) => {
    const p = pack(t);
    p.create();
    change(p);
    writeJson(new URL('catalogue.json', p.artRoot), p.manifest);
    assert.throws(p.install, pattern);
  });
}
