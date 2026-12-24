// Import self-contained rows from the community Epic 40,000 Compendium.
// Referenced profiles ("as ...") and war engine sheets use different layouts.
import { writeFile } from 'node:fs/promises';

const pages = [
  ['Imperium', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfTheImperium/ImperialUnitSummaries.htm'],
  ['Orks', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/WaaaghArmiesOfTheOrks/OrkUnitSummaries.htm'],
  ['Eldar', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfTheEldar/EldarUnitSummaries.htm'],
  ['Chaos', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfChaos/ChaosUnitSummaries.htm'],
  ['Tyranids', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfTheTyranids/TyranidUnitSummaries.htm'],
  ['Squats', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfTheSquats/SquatUnitSummaries.htm']
];

const strip = (html) => html.split(/<span class="CommentInline"/)[0]
  .replace(/<a [^>]*class="MCTextPopup[^>]*>.*?<\/a>/gis, '')
  .replace(/<[^>]*>/g, ' ').replace(/&#160;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+,/g, ',').replace(/\s+/g, ' ').trim().replace(/\s*[*†]+$/, '').trim();

const profiles = [];
for (const [faction, url] of pages) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url + ' failed with HTTP ' + response.status);
  const html = await response.text();
  for (const table of html.matchAll(/<table [^>]*class="TableStyle-Datasheet"[^>]*>(.*?)<\/table>/gis)) {
    const group = strip(table[1].match(/<caption>(.*?)<\/caption>/is)?.[1] ?? '')
      .replace(/\s+datasheets?$/i, '');
    for (const row of table[1].matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gis)) {
      const cells = [...row[1].matchAll(/<td\b[^>]*>(.*?)<\/td>/gis)].map((m) => strip(m[1]));
      if (cells.length !== 7 || !cells[0] || !/^(?:\d+cm|flyer)$/i.test(cells[1])) continue;
      const [name, speed, range, firepower, assault, armour, special] = cells;
      profiles.push({ faction, group, name, speed, range, firepower, assault, armour, special });
    }
  }
  if (!profiles.some(p => p.faction === faction)) throw new Error('Missing profiles for ' + faction);
}

await writeFile(new URL('../web/profiles.json', import.meta.url),
  JSON.stringify({ sources: Object.fromEntries(pages), profiles }, null, 2) + '\n');
