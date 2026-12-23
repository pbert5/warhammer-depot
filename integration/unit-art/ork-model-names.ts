// These names refer to the same model or its unit. Glyphs are also shared
// between distinct units, so the glyph catalogue cannot define these groups.
export const orkModelNames = [
  ['beast-snagga-boy', 'beast-snagga-boyz'],
  ['big-ed-bossbunka', 'biged-bossbunka'],
  ['boy', 'boyz'],
  ['breaka-boy', 'breaka-boyz'],
  ['burna-boy', 'burna-boyz'],
  ['deffkopta', 'deffkoptas', 'kopta'],
  ['flash-git', 'flash-gitz'],
  ['flya', 'flyas', 'flyer', 'flyers'],
  ['flyboy', 'flyboyz'],
  ['gretchin', 'grot', 'grots'],
  ['grot-tank', 'grot-tanks'],
  ['killa-kan', 'killa-kans'],
  ['kommando', 'kommandos'],
  ['loota', 'lootas'],
  ['meganob', 'meganobz', 'mega-nob', 'mega-nobz'],
  ['mek-gun', 'mek-gunz'],
  ['nob', 'nobz'],
  ['oddboy', 'oddboyz', 'odd-boy', 'odd-boyz'],
  ['rukkatrukk-squigbuggy', 'rukkatrukk-squigbuggies'],
  ['spanner', 'spanners'],
  ['squighog-boy', 'squighog-boyz'],
  ['stormboy', 'stormboyz'],
  ['tankbusta', 'tankbustas'],
  ['warbiker', 'warbikers'],
  ['warbuggy', 'warbuggies'],
  ['wartrakk', 'wartrakks'],
  ['weirdboy', 'weird-boy'],
  ['weirdboy-boss', 'weird-boy-boss', 'boss-weirdboy', 'boss-weird-boy'],
  ['oddboy-boss', 'odd-boy-boss'],
  ['bannernob', 'nob-with-waaagh-banner']
] as const satisfies readonly (readonly [string, ...string[]])[];

const namesByKey = new Map<string, readonly [string, ...string[]]>(
  orkModelNames.flatMap((keys) => keys.map((key) => [key, keys] as const))
);

export function orkModelKeys(key: string): readonly [string, ...string[]] {
  return namesByKey.get(key) ?? [key];
}

export function orkModelAssignment<T>(assignments: Record<string, T>, key: string): T | undefined {
  // Preserve exact matches in older files with separate assignments.
  return assignments[key] ?? orkModelKeys(key).map((alias) => assignments[alias]).find(Boolean);
}
