import { readFile, writeFile } from 'node:fs/promises';

const root = '/tmp/stock-n26/source';
const pages = [
  ['ranged-weapons', 'Weapons'], ['close-combat-weapons', 'Weapons'], ['armour', 'Wargear'],
  ['field-armour', 'Wargear'], ['personal-equipment', 'Wargear'], ['gang-equipment', 'Wargear'],
  ['weapon-accesories', 'Wargear']
];
const sourceBase = 'https://www.necroraw.com.ru/docs/n26/trading-post/';
const clean = (value) => value.replace(/<[^>]*>/g, ' ').replace(/&(?:#39|apos);/g, "'").replace(/&amp;/g, '&').replace(/[\u200b\u200c\u200d]/g, '').replace(/\s+/g, ' ').trim();
const entries = new Map();
const rarity = (value) => clean(value) || 'Common';
function add(item) {
  if (!item.name || item.name === '-' || /^core trading post$/i.test(item.name)) return;
  const name = item.name.replace(/\*$/, '').trim();
  const key = `${name}|${item.category}|${item.cost ?? 'null'}|${item.availability}`;
  const old = entries.get(key);
  if (old) { old.profiles.push(...(item.profiles ?? [])); return; }
  entries.set(key, { ...item, name });
}
function tableRows(table, category, itemClass, source, market) {
  const rows = table.split(/<tr[^>]*>/i).slice(1).map((chunk) => [...chunk.split(/<tr[^>]*>/i)[0].matchAll(/<td[^>]*>([\s\S]*?)(?=<td|<\/table|$)/gi)].map((x) => clean(x[1]))).filter((r) => r.length >= 9);
  let parent = '';
  let parentCost = null;
  for (const row of rows) {
    const [raw, short, long, strength, ap, damage, traits, credits, tp] = row;
    if (!raw) continue;
    const variant = raw.startsWith('-');
    const name = (variant && parent ? `${parent} ${raw.slice(1).trim()}` : raw).replace(/\s+/g, ' ').trim();
    if (!variant) { parent = raw; parentCost = /^\d+$/.test(credits) ? Number(credits) : null; }
    const priceText = credits || '';
    const base = /^\d+$/.test(priceText) ? Number(priceText) : /^\+[0-9]+$/.test(priceText) && parentCost !== null ? parentCost + Number(priceText.slice(1)) : null;
    add({ name, category, itemClass, cost: base, priceText, availability: tp === '-' || !tp ? 'Common' : `TP ${tp}`, market, source, profiles: [{ name: variant ? raw.slice(1).trim() : 'Standard', short, long, accuracyShort: '', accuracyLong: '', strength, ap, damage, ammo: '', traits, lethality: '' }] });
  }
}
function proseEntries(article, category, itemClass, source, market) {
  const headings = [...article.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)];
  for (let i = 0; i < headings.length; i++) {
    const name = clean(headings[i][1]); if (!name || /^core trading post$/i.test(name)) continue;
    const end = headings[i + 1]?.index ?? article.length;
    const block = article.slice(headings[i].index + headings[i][0].length, end);
    for (const line of [...block.matchAll(/<strong[^>]*>([\s\S]*?)<\/strong>/g)].map((m) => clean(m[1]))) {
      if (!/credit|credits/i.test(line)) continue;
      const match = line.match(/^(.*?):?\s*([+]?\d+)\s*credits?\s*-\s*(TP\s*\d+|Common|[A-Za-z]+(?:\s*\(\d+\))?)/i);
      if (!match) continue;
      const label = match[1].trim();
      add({ name: label ? `${name} - ${label}` : name, category, itemClass, cost: Number(match[2]), priceText: match[2], availability: rarity(match[3]), market, source, profiles: [] });
    }
  }
}
for (const [slug, itemClass] of pages) {
  const source = `${sourceBase}${slug}`;
  const article = await readFile(`${root}/${slug}.html`, 'utf8');
  const tables = [...article.matchAll(/<table[\s\S]*?<\/table>/g)];
  for (const table of tables) {
    const before = article.slice(0, table.index);
    const heading = [...before.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].at(-1);
    tableRows(table[0], clean(heading?.[1] ?? 'General'), itemClass, source, 'General');
  }
  proseEntries(article, slug === 'field-armour' ? 'Field Armour' : slug === 'weapon-accesories' ? 'Weapon Accessories' : slug === 'personal-equipment' ? 'Personal Equipment' : slug === 'gang-equipment' ? 'Gang Equipment' : 'Armour', itemClass, source, 'General');
}
const output = [...entries.values()].map((item) => ({ ...item, profiles: item.profiles.filter((p, i, a) => a.findIndex((x) => JSON.stringify(x) === JSON.stringify(p)) === i) }));
if (output.length < 100) throw new Error(`Expected full N26 stock, got ${output.length}`);
await writeFile('/tmp/stock-n26/n26.json', `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${output.length} entries`);
