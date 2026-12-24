#!/usr/bin/env node
import { readFile } from 'node:fs/promises';

const catalogue = JSON.parse(await readFile(new URL('../web/catalogue.json', import.meta.url)));
if (catalogue.source !== 'https://ijw.on-rev.com/armyforge_temp/index_e40k.html') throw new Error('unexpected source');
if (!Array.isArray(catalogue.detachments) || catalogue.detachments.length !== 48) throw new Error('detachment count changed');
const factions = new Set(catalogue.detachments.map(d => d.faction));
for (const faction of ['Imperium', 'Orks', 'Eldar', 'Chaos', 'Tyranids', 'Squats']) if (!factions.has(faction)) throw new Error(`missing ${faction}`);
for (const d of catalogue.detachments) {
  if (d.id.includes('_IJW_') || d.id.startsWith('E40K_Tau_')) throw new Error(`non-original list: ${d.id}`);
  if (!d.url.startsWith('https://ijw.on-rev.com/armyforge_temp/lists/')) throw new Error(`bad URL: ${d.id}`);
  if (!d.entries.length) throw new Error(`empty list: ${d.id}`);
  const seen = new Set();
  for (const e of d.entries) {
    if (!e.name || e.name.length > 100 || !e.role || e.role.length > 60 || !Number.isInteger(e.points) || e.points <= 0) throw new Error(`bad entry in ${d.id}`);
    const key = `${e.role}|${e.name}|${e.points}`;
    if (seen.has(key)) throw new Error(`duplicate entry in ${d.id}`);
    seen.add(key);
  }
}
const facts = catalogue.detachments.find(d => d.id === 'E40K_Imperium_SM_Detachment');
if (!facts.entries.some(e => e.name === '2 Space Marine Units' && e.points === 30 && e.role === 'Main force')) throw new Error('missing Space Marine priced alternative');
if (!facts.entries.some(e => e.name === 'Captain (SM w. Hero)' && e.points === 25 && e.role === 'Command')) throw new Error('missing Captain priced alternative');
if (facts.entries.some(e => e.points === 0)) throw new Error('zero-cost placeholder retained');
console.log(`validated ${catalogue.detachments.length} original Epic 40,000 detachments`);
