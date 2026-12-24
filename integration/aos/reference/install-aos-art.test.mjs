import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { installAosArt } from '../../unit-art/install-aos-art.mjs';

const temporary = [];
afterEach(() => { for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true }); });

describe('AoS art installer', () => {
  it('rejects a partial pack instead of silently publishing it', () => {
    const directory = mkdtempSync(join(tmpdir(), 'aos-art-'));
    temporary.push(directory);
    writeFileSync(join(directory, 'catalogue.json'), '{}');
    expect(() => installAosArt({ artRoot: pathToFileURL(`${directory}/`) })).toThrow(/Incomplete AoS art pack/);
  });

  it('rejects unsafe files in an otherwise present pack', () => {
    const directory = mkdtempSync(join(tmpdir(), 'aos-art-'));
    temporary.push(directory);
    mkdirSync(join(directory, 'thumbs'));
    mkdirSync(join(directory, 'large'));
    writeFileSync(join(directory, 'catalogue.json'), '{}');
    writeFileSync(join(directory, 'thumbs', '../unsafe.txt'), 'x');
    expect(() => installAosArt({ artRoot: pathToFileURL(`${directory}/`) })).toThrow(/Invalid AoS catalogue|Invalid AoS art file/);
  });
});
