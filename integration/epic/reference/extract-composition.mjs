#!/usr/bin/env node

// Extract the composition notes published with the offline Armyforge list
// snapshot. The app consumes the generated JSON and never needs to visit the
// source list while a player is browsing.
import { readFile, writeFile } from 'node:fs/promises';

const base = 'https://ijw.on-rev.com/armyforge_temp/';
const catalogue = JSON.parse(await readFile(new URL('../web/catalogue.json', import.meta.url)));
const clean = (value) => String(value ?? '')
  .replace(/<br\s*\/?>/gi, '\n')
  .replace(/<[^>]*>/g, '')
  .replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<')
  .replace(/\s+/g, ' ').trim();
const list = (value) => Array.isArray(value) ? value : [];
const names = (rows) => rows.map((row) => clean(row?.name)).filter(Boolean).join(', ');
const count = (constraint) => {
  const min = Number(constraint.min ?? 0);
  const max = Number(constraint.max);
  if (min === 1 && max === 1) return 'exactly 1';
  if (min > 0 && Number.isFinite(max) && max !== min) return `at least ${min} and at most ${max}`;
  if (min > 0) return `at least ${min}`;
  if (Number.isFinite(max)) return `at most ${max}`;
  return 'any number of';
};

const composition = {};
for (const detachment of catalogue.detachments) {
  const response = await fetch(detachment.url);
  if (!response.ok) throw new Error(`${detachment.id}: HTTP ${response.status}`);
  const source = JSON.parse(await response.text());
  const formationRows = list(source.sections).flatMap((section) => list(section.formations));
  const formationNames = new Map(formationRows.map((row) => [row.id, clean(row.name || row.units)]));
  const upgrades = new Map(list(source.upgrades).map((row) => [row.id, clean(row.name)]));
  const notes = [];
  const description = clean(String(source.id ?? '').split('<br>')[1] ? source.id : '');
  if (description) notes.push(description);
  for (const note of list(source.notes)) {
    const value = clean(note);
    if (value) notes.push(value);
  }
  for (const constraint of list(source.formationConstraints)) {
    const subject = clean(constraint.name);
    const target = list(constraint.forEach).map((id) => formationNames.get(id)).filter(Boolean);
    const applies = target.length ? ` per ${target.join(', ')}` : '';
    const choices = names(list(constraint.from).map((id) => ({ name: formationNames.get(id) })));
    if (subject && choices) notes.push(`${subject}: ${count(constraint)} choice${count(constraint) === 'exactly 1' ? '' : 's'} from ${choices}${applies}.`);
    else if (subject) notes.push(`${subject}: ${count(constraint)} choice${count(constraint) === 'exactly 1' ? '' : 's'}${applies}.`);
  }
  for (const constraint of list(source.upgradeConstraints)) {
    const targets = list(constraint.appliesTo).map((id) => formationNames.get(id)).filter(Boolean);
    const choices = list(constraint.from).map((id) => upgrades.get(id)).filter(Boolean);
    if (!targets.length || !choices.length) continue;
    notes.push(`${targets.join(', ')}: ${count(constraint)} from ${choices.join(', ')}.`);
  }
  composition[detachment.id] = [...new Set(notes)];
}

await writeFile(new URL('../web/composition.json', import.meta.url), `${JSON.stringify(composition, null, 2)}\n`);
console.log(`extracted composition for ${Object.keys(composition).length} Epic detachments`);
