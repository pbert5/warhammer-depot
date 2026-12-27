import AC from './puppy-factions/AC';
import AE from './puppy-factions/AE';
import AM from './puppy-factions/AM';
import AS from './puppy-factions/AS';
import AdM from './puppy-factions/AdM';
import AoI from './puppy-factions/AoI';
import CD from './puppy-factions/CD';
import CSM from './puppy-factions/CSM';
import DG from './puppy-factions/DG';
import DRU from './puppy-factions/DRU';
import EC from './puppy-factions/EC';
import GC from './puppy-factions/GC';
import GK from './puppy-factions/GK';
import LoV from './puppy-factions/LoV';
import NEC from './puppy-factions/NEC';
import ORK from './puppy-factions/ORK';
import QI from './puppy-factions/QI';
import QT from './puppy-factions/QT';
import SM from './puppy-factions/SM';
import TAU from './puppy-factions/TAU';
import TL from './puppy-factions/TL';
import TS from './puppy-factions/TS';
import TYR from './puppy-factions/TYR';
import UA from './puppy-factions/UA';
import WE from './puppy-factions/WE';

export const puppyFactions = {
  AC,
  AE,
  AM,
  AS,
  AdM,
  AoI,
  CD,
  CSM,
  DG,
  DRU,
  EC,
  GC,
  GK,
  LoV,
  NEC,
  ORK,
  QI,
  QT,
  SM,
  TAU,
  TL,
  TS,
  TYR,
  UA,
  WE
};

// Match the longest label first, even in a sentence. Group expressions by
// initial so a text update never scans thousands of individual patterns.
const normal = (key: string) => key.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
const aliases = new Map<string, string>();
const groups = new Map<string, string[]>();
for (const faction of Object.values(puppyFactions)) {
  for (const [key, name] of Object.entries(faction)) {
    const label = normal(key);
    aliases.set(label, name);
    const initial = label[0];
    if (!groups.has(initial)) groups.set(initial, []);
    groups.get(initial)!.push(label);
  }
}
const patterns = new Map<string, RegExp>();
for (const [initial, labels] of groups) {
  const options = labels
    .sort((a, b) => b.length - a.length)
    .map((label) =>
      label
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replaceAll("'", "['‘’]")
        .replaceAll(' ', '\\s+')
    );
  patterns.set(initial, new RegExp('(?:' + options.join('|') + ')(?![\\p{L}\\d_])', 'iuy'));
}

// Insert replacements once. A translated name must not be translated again.
export function translateLabels(text: string, translateWord: (word: string) => string) {
  const exact = aliases.get(normal(text));
  if (exact) return exact;
  const words = /(?<![\p{L}\d_])['’]?[\p{L}]+(?![\p{L}\d_])/gu;
  let output = '',
    start = 0,
    match;
  while ((match = words.exec(text))) {
    output += text.slice(start, match.index);
    const pattern = patterns.get(normal(match[0][0]));
    if (pattern) pattern.lastIndex = match.index;
    const label = pattern?.exec(text);
    if (label) {
      output += aliases.get(normal(label[0]))!;
      words.lastIndex = match.index + label[0].length;
    } else output += translateWord(match[0]);
    start = words.lastIndex;
  }
  return output + text.slice(start);
}
