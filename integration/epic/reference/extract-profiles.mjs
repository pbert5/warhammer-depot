// Refresh helper for profiles.json. It reads only the six official Compendium
// unit-summary tables; rows that inherit another profile are intentionally
// skipped because resolving them would require making assumptions.
// Run in the Compose data container when refreshing, never as part of an
// offline application build.
const pages = [
  ['Imperium', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfTheImperium/ImperialUnitSummaries.htm'],
  ['Orks', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/WaaaghArmiesOfTheOrks/OrkUnitSummaries.htm'],
  ['Eldar', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfTheEldar/EldarUnitSummaries.htm'],
  ['Chaos', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfChaos/ChaosUnitSummaries.htm'],
  ['Tyranids', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfTheTyranids/TyranidUnitSummaries.htm'],
  ['Squats', 'https://thehobby.zone/resources/e40k-compendium/Content/Armies/ArmiesOfTheSquats/SquatUnitSummaries.htm']
];

const strip = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&#160;/g, ' ')
  .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const profiles = [];
for (const [faction, url] of pages) {
  const html = await (await fetch(url)).text();
  for (const row of html.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gis)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>(.*?)<\/td>/gis)].map((m) => strip(m[1]));
    if (cells.length !== 7 || !cells[0] || cells.slice(1, 6).some((cell) => !cell) || /^(As|Movement|Speed)$/i.test(cells[1])) continue;
    profiles.push({ faction, name: cells[0].replace(/\s*[*†]+$/, ''), speed: cells[1], range: cells[2], firepower: cells[3], assault: cells[4], armour: cells[5], special: cells[6] });
  }
}
console.log(JSON.stringify({ source: pages.map(([f, url]) => `${f}: ${url}`).join('\n'), profiles }, null, 2));
