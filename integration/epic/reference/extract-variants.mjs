#!/usr/bin/env node
// The Compendium renders variant rows as “As <base>”. Keep this checked-in,
// self-contained snapshot so the reference page remains usable offline.
import { readFile, writeFile } from 'node:fs/promises';

const output = new URL('../web/variants.json', import.meta.url);
const entries = JSON.parse(await readFile(output, 'utf8'));
const profileData = JSON.parse(await readFile(new URL('../web/profiles.json', import.meta.url)));
const key = (value) => value.faction + '\u0000' + value.name;
const keys = new Set(profileData.profiles.map(key));
for (const entry of entries) {
  if (!keys.has(entry.faction + '\u0000' + entry.base))
    throw new Error('variant base is not a profile: ' + entry.faction + ' / ' + entry.base);
  for (const value of ['faction', 'group', 'base', 'name', 'changes']) {
    if (typeof entry[value] !== 'string' || !entry[value].trim()) throw new Error('missing variant ' + value);
  }
}
const unique = new Set(entries.map((entry) => [entry.faction, entry.group, entry.base, entry.name].join('\u0000')));
if (unique.size !== entries.length) throw new Error('duplicate Epic variant');
await writeFile(output, JSON.stringify(entries, null, 2) + '\n');
console.log('validated ' + entries.length + ' Epic 40,000 variants');
