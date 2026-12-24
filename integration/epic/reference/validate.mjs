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
    if (!e.name || e.name.length > 100 || !e.role || /[<>]/u.test(e.role) || e.role.length > 60 || !Number.isInteger(e.points) || e.points <= 0) throw new Error(`bad entry in ${d.id}`);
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

const warband = catalogue.detachments.find(d => d.id === 'E40K_Ork_Warband');
if (!warband.entries.some(e => e.role === 'Main force' && e.name === 'Ork Unit' && e.points === 9))
  throw new Error('missing Ork unit price');
if (new Set(catalogue.detachments.map(d => d.id)).size !== catalogue.detachments.length)
  throw new Error('duplicate detachment ID');
const { profiles, sources } = JSON.parse(await readFile(new URL('../web/profiles.json', import.meta.url)));
const seenProfiles = new Set();
if (profiles.length !== 138) throw new Error('profile count changed');
for (const profile of profiles) {
  const { faction, group, name, speed, armour } = profile;
  const id = [faction, group, name].join('/');
  if (!factions.has(faction) || !sources[faction]?.startsWith('https://thehobby.zone/resources/e40k-compendium/'))
    throw new Error('missing profile source for ' + id);
  if (!group || !name || !/^(?:\d+cm|flyer)$/i.test(speed) || !/^\d\+$/.test(armour) ||
    Object.values(profile).some(value => typeof value !== 'string' || value.length > 100 || /[<>]/.test(value)))
    throw new Error('invalid profile ' + id);
  if (seenProfiles.has(id)) throw new Error('duplicate profile ' + id);
  seenProfiles.add(id);
}
if (!profiles.some(p => p.faction === 'Orks' && p.name === 'Stompa' && p.firepower === '4' && p.range === '45cm'))
  throw new Error('missing Stompa profile');
console.log('validated ' + profiles.length + ' Epic 40,000 unit profiles');

const variants = JSON.parse(await readFile(new URL('../web/variants.json', import.meta.url)));
const composition = JSON.parse(await readFile(new URL('../web/composition.json', import.meta.url)));
const variantKeys = new Set();
for (const { faction, group, base, name, changes } of variants) {
  const parent = [faction, group, base].join('/');
  const id = parent + '/' + name;
  if (!seenProfiles.has(parent) || !name || !changes || variantKeys.has(id))
    throw new Error('invalid Epic variant ' + id);
  variantKeys.add(id);
}
if (variants.length !== 57) throw new Error('Epic variant count changed');
for (const { id } of catalogue.detachments) {
  const notes = composition[id];
  if (!Array.isArray(notes) || !notes.length || notes.some(line =>
    typeof line !== 'string' || !line.trim() || /<|https?:/i.test(line)))
    throw new Error('missing or invalid composition notes for ' + id);
}
console.log('validated Epic variants and detachment composition');
