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
const count = (constraint) => {
  const min = Number(constraint.min ?? 0);
  const max = Number(constraint.max);
  if (min === 1 && max === 1) return 'exactly 1';
  if (min > 0 && Number.isFinite(max) && max !== min) return `${min}-${max}`;
  if (min > 0) return `at least ${min}`;
  if (Number.isFinite(max)) return `up to ${max}`;
  return '';
};

const composition = {};
for (const detachment of catalogue.detachments) {
  const response = await fetch(detachment.url);
  if (!response.ok) throw new Error(`${detachment.id}: HTTP ${response.status}`);
  const source = JSON.parse(await response.text());
  const formationRows = list(source.sections).flatMap((section) => list(section.formations));
  const formationNames = new Map(formationRows.map((row) => [row.id, clean(row.name || row.units)]));
  const notes = [];
  const chain = String(source.id ?? '').match(/<b>Chain of Command:<\/b>\s*([^<]+)/i)?.[1];
  if (chain && !/^n\/a$/i.test(clean(chain))) notes.push(`Chain of command: ${clean(chain).replace(/[.]$/, '')}.`);
  const commandTax = formationRows.find((row) => /command/i.test(row.name ?? '') && Number.isFinite(row.pts) && row.pts > 0 && /hq tax/i.test(row.units ?? ''));
  if (commandTax) notes.push(`Detachment HQ tax: ${commandTax.pts} points.`);
  for (const constraint of list(source.formationConstraints)) {
    const subject = clean(constraint.name);
    const amount = count(constraint);
    if (!subject || !amount) continue;
    const target = list(constraint.forEach).map((id) => formationNames.get(id)).filter(Boolean);
    const applies = [constraint.perArmy ? 'per army' : '', target.length ? `per ${clean(constraint.name2) || (target.length === 1 ? target[0] : 'each listed formation')}` : '']
      .filter(Boolean).join(' ');
    const scope = applies ? ` ${applies}` : '';
    const noun = amount === 'exactly 1' || amount === 'up to 1' ? 'selection' : 'selections';
    notes.push(`${subject}: ${amount} ${noun}${scope ? ` ${scope.trim()}` : ''}.`);
  }
  composition[detachment.id] = [...new Set(notes)].slice(0, 7);
}

await writeFile(new URL('../web/composition.json', import.meta.url), `${JSON.stringify(composition, null, 2)}\n`);
console.log(`extracted composition for ${Object.keys(composition).length} Epic detachments`);
