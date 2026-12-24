#!/usr/bin/env node

// Imports the original (non-IJW-fandex) Armyforge Epic 40,000 JSON lists.
// This uses JSON.parse only; it never evaluates JavaScript from the source site.
import { mkdir, writeFile } from 'node:fs/promises';

const base = 'https://ijw.on-rev.com/armyforge_temp/';
const ids = [
  'E40K_ChaosBlackCrusade_CSM_Detachment', 'E40K_ChaosBlackCrusade_Cultist_Detachment',
  'E40K_ChaosBlackCrusade_Daemon_Detachment', 'E40K_ChaosBlackCrusade_Flyer',
  'E40K_ChaosBlackCrusade_Chaos_Engines_Detachment', 'E40K_ChaosBlackCrusade_CSM_Armoured_Detachment',
  'E40K_ChaosBlackCrusade_War_Engine', 'E40K_ChaosBlackCrusade_Supreme_Commander',
  'E40K_Imperium_IG_Tank', 'E40K_Imperium_IG_Artillery', 'E40K_Imperium_IG_Commander',
  'E40K_Imperium_IG_Detachment_Firepower',
  'E40K_Imperium_Superheavy_Tank', 'E40K_Imperium_SM_Detachment', 'E40K_Imperium_SM_Armoured',
  'E40K_Imperium_SM_Commander', 'E40K_Imperium_SM_Deathwing', 'E40K_Imperium_SM_Ravenwing',
  'E40K_Imperium_SM_White_Scars', 'E40K_Imperium_Titan_Legion', 'E40K_Imperium_Air',
  'E40K_Imperium_Tunneller', 'E40K_Imperium_Hellbore',
  'E40K_Tyranid_Swarm', 'E40K_Tyranid_Mycetic_Swarm', 'E40K_Tyranid_Bio-Titan',
  'E40K_Tyranid_Nexus', 'E40K_Eldar_Warhost', 'E40K_Eldar_Harlequins', 'E40K_Eldar_Titans',
  'E40K_Tyranid_Cult',
  'E40K_Eldar_Engines', 'E40K_Eldar_Fleet', 'E40K_Eldar_Commander', 'E40K_Ork_Warband',
  'E40K_Ork_KoS', 'E40K_Ork_Gargants', 'E40K_Ork_Fortress', 'E40K_Ork_Flyers',
  'E40K_Ork_Warlord', 'E40K_Ork_Gargant_Warlord', 'E40K_Squat_Lord', 'E40K_Squat_Stronghold',
  'E40K_Squat_Artillery', 'E40K_Squat_Tunnellers', 'E40K_Squat_Super_Heavy',
  'E40K_Squat_Land_Train', 'E40K_Squat_Airwing'
];

const factionFor = id => id.startsWith('E40K_Chaos') ? 'Chaos'
  : id.startsWith('E40K_Imperium') ? 'Imperium'
  : id.startsWith('E40K_Tyranid') ? 'Tyranids'
  : id.startsWith('E40K_Eldar') ? 'Eldar'
  : id.startsWith('E40K_Ork') ? 'Orks' : 'Squats';
const clean = value => String(value ?? '').replace(/<sup[^>]*>.*?<\/sup>/gi, '')
  .replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const entryName = value => {
  let name = clean(value);
  if (name.length > 100) name = name.replace(/\s*\([^)]*\)/g, '').trim();
  return name.length <= 100 ? name : `${name.slice(0, 97).trim()}...`;
};
const title = id => id.replace(/^E40K_/, '').replaceAll('_', ' ').replace(/\bIG\b/g, 'Imperial Guard')
  .replace(/\bSM\b/g, 'Space Marine').replace(/\bKoS\b/g, 'Kult of Speed');
const role = section => ({ 'main force': 'Main force', command: 'Command', support: 'Support' }[section.toLowerCase()] ?? section);

const detachments = [];
for (const id of ids) {
  const response = await fetch(`${base}lists/${id}.json`);
  if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`);
  const list = JSON.parse(await response.text());
  const usedUpgradeIds = new Set();
  const entries = [];
  const formations = (list.sections ?? []).flatMap(section => (section.formations ?? []).map(formation => ({ section, formation })));
  const required = new Map();
  for (const constraint of list.upgradeConstraints ?? []) {
    if (!(constraint.min > 0)) continue;
    for (const formationId of constraint.appliesTo ?? []) {
      const choices = (constraint.from ?? []).map(id => (list.upgrades ?? []).find(upgrade => upgrade.id === id))
        .filter(upgrade => upgrade && Number.isFinite(upgrade.pts) && upgrade.pts > 0);
      if (choices.length) required.set(formationId, choices);
    }
  }
  for (const { section, formation } of formations) {
      if (!Number.isFinite(formation.pts)) continue;
      const formationRole = role(clean(section.name) || 'Other');
      if (formation.pts > 0) {
        const units = formation.numunits > 1 && !new RegExp(`\\b${formation.numunits}\\b`).test(formation.name ?? '')
          ? ` (${formation.numunits} units)` : '';
        entries.push({ name: formation.name === 'Command' && /HQ Tax/i.test(formation.units) ? 'Detachment HQ' : entryName(`${formation.name}${units}`), role: formationRole, points: formation.pts });
      } else if (required.has(formation.id)) {
        for (const upgrade of required.get(formation.id)) entries.push({ name: entryName(upgrade.name), role: formationRole, points: upgrade.pts });
      }
      for (const upgradeId of formation.upgrades ?? []) usedUpgradeIds.add(upgradeId);
  }
  // Keep only upgrades reachable from a formation or an explicit constraint.
  for (const constraint of list.upgradeConstraints ?? []) for (const upgradeId of constraint.from ?? []) usedUpgradeIds.add(upgradeId);
  for (const upgrade of list.upgrades ?? []) {
    if (!usedUpgradeIds.has(upgrade.id) || !Number.isFinite(upgrade.pts) || upgrade.pts <= 0) continue;
    const units = upgrade.numunits > 1 && !new RegExp(`\\b${upgrade.numunits}\\b`).test(upgrade.name ?? '')
      ? ` (${upgrade.numunits} units)` : '';
    const name = entryName(`${upgrade.name}${units}`);
    if (!entries.some(e => e.name === name && e.points === upgrade.pts))
      entries.push({ name, role: 'Upgrade', points: upgrade.pts });
  }
  const unique = [...new Map(entries.map(entry => [`${entry.role}|${entry.name}|${entry.points}`, entry])).values()];
  detachments.push({ id, faction: factionFor(id), name: entryName(String(list.id ?? '').split('<br>')[0]) || title(id),
    url: `${base}lists/${id}.json`, entries: unique });
}

const output = new URL('../web/catalogue.json', import.meta.url);
await mkdir(new URL('../web/', import.meta.url), { recursive: true });
await writeFile(output, `${JSON.stringify({ source: `${base}index_e40k.html`, detachments }, null, 2)}\n`);
