#!/usr/bin/env node
import { readFile } from 'node:fs/promises';

const catalogue = JSON.parse(await readFile(new URL('../web/catalogue.json', import.meta.url)));
if (catalogue.source !== 'https://ijw.on-rev.com/armyforge_temp/index_e40k.html') throw new Error('unexpected source');
if (!Array.isArray(catalogue.detachments) || catalogue.detachments.length !== 44) throw new Error('detachment count changed');
const factions = new Set(catalogue.detachments.map(d => d.faction));
for (const faction of ['Imperium', 'Orks', 'Eldar', 'Chaos', 'Tyranids', 'Squats']) if (!factions.has(faction)) throw new Error(`missing ${faction}`);
for (const d of catalogue.detachments) {
  if (d.id.includes('_IJW_') || d.id.startsWith('E40K_Tau_')) throw new Error(`non-original list: ${d.id}`);
  if (!d.url.startsWith('https://ijw.on-rev.com/armyforge_temp/lists/')) throw new Error(`bad URL: ${d.id}`);
  if (!d.entries.length) throw new Error(`empty list: ${d.id}`);
  for (const e of d.entries) {
    if (!e.name || !e.role || !Number.isInteger(e.points) || e.points < 0) throw new Error(`bad entry in ${d.id}`);
  }
}
console.log(`validated ${catalogue.detachments.length} original Epic 40,000 detachments`);
