// Match the longest label first, even in a sentence. Group expressions by
// initial so a text update never scans thousands of individual patterns.
const normal = (key: string) => key.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
export function labelTranslator(
  tables: Record<string, string>[],
  originals: readonly string[] = []
) {
  const aliases = new Map<string, string | null>();
  for (const faction of tables) {
    for (const [key, name] of Object.entries(faction)) aliases.set(normal(key), name);
  }
  // Match protected labels alongside aliases so multi-word names stay intact.
  for (const label of originals) aliases.set(normal(label), null);
  const groups = new Map<string, string[]>();
  for (const label of aliases.keys()) {
    const initial = label[0];
    if (!groups.has(initial)) groups.set(initial, []);
    groups.get(initial)!.push(label);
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
  return function translateLabels(text: string, translateWord: (word: string) => string) {
    const exact = aliases.get(normal(text));
    if (exact !== undefined) return exact ?? text;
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
        output += aliases.get(normal(label[0])) ?? label[0];
        words.lastIndex = match.index + label[0].length;
      } else output += translateWord(match[0]);
      start = words.lastIndex;
    }
    return output + text.slice(start);
  };
}
