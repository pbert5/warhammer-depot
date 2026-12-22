export type WeaponKind = 'melee' | 'ranged';

type GlyphRule = readonly [RegExp, string];

// Match the more descriptive families before generic terms like "gun" and "blade".
// The artwork is Ork, so these also serve as family cues for other factions.
const shared: readonly GlyphRule[] = [
  [/\b(?:chain\w*(?:blade|sword|fist|cleaver|axe|sabre|saw)\w*|\w*saw\w*|\w*buzz\w*)\b/, 'buzz'],
  [/\b(?:\w*burna\w*|\w*skorch\w*|\w*flam\w*|\w*incinerator\w*|immolation\w*|\w*melta\w*)\b/, 'skorch'],
  [/\b(?:\w*shokk\w*|\w*shock\w*|(?:arc|tesla)(?:\b|cannon)|lightning)\b/, 'shokka'],
  [/\b(?:\w*rokkit\w*|\w*rocket\w*|\w*missile\w*|torpedo\w*)\b/, 'rokkit'],
  [/\b(?:\w*stikkbomb\w*|\w*grenade\w*)\b/, 'stikk'],
  [/\b(?:\w*bomm\w*|bomb\w*|mine\w*|explosive\w*|\w*busta\w*)\b/, 'bomm'],
  [/\b(?:\w*zzap\w*|\w*plasm\w*|las(?:er|gun|pistol|cannon|blaster|fusil|lock|rifle|talon|volley)\w*|\w*volkite\w*|beam\w*|\w*blasta\w*)\b/, 'zzap'],
  [/\b(?:\w*kannon\w*|\w*cannon\w*|\w*mortar\w*|howitzer\w*|artillery)\b/, 'kannon'],
  [/\b(?:\w*slugga\w*|\w*pistol\w*|\w*revolver\w*)\b/, 'slug']
];

const melee: readonly GlyphRule[] = [
  [/\b(?:\w*choppa\w*|\w*cleaver\w*|\w*axe\w*|\w*hatchet\w*)\b/, 'dreg'],
  [/\b(?:klaw\w*|claw\w*|talon\w*|fang\w*|teeth|tusk\w*|maw\w*|jaw\w*)\b/, 'snaga'],
  [/\b(?:\w*fist\w*|gauntlet\w*|punch\w*)\b/, 'snog'],
  [/\b(?:\w*hammer\w*|\w*maul\w*|\w*mace\w*|\w*club\w*|\w*bludgeon\w*)\b/, 'duff'],
  [/\b(?:\w*spear\w*|\w*lance\w*|\w*halberd\w*|\w*pike\w*|\w*glaive\w*)\b/, 'skar'],
  [/\b(?:\w*sword\w*|\w*blade\w*|\w*sabre\w*|\w*dagger\w*|knives|\w*knife\w*)\b/, 'snik'],
  [/\b(?:\w*headbutt\w*|\w*eadbutt\w*|\w*ram|\w*impact\w*)\b/, 'bonk'],
  [/\b(?:stomp\w*|\w*hoov\w*|feet|\w*track\w*|\w*wheel\w*)\b/, 'stomp']
];

const ranged: readonly GlyphRule[] = [
  [/\b(?:\w*shoota\w*|\w*dakka\w*|\w*gatling\w*|\w*rotary\w*)\b/, 'dakka'],
  [/\b(?:\w*tellyport\w*|\w*teleport\w*)\b/, 'tellyport'],
  [/\b(?:\w*snazzgun\w*|\w*kombi\w*|\w*combi\w*|\w*shuriken\w*|\w*splinter\w*)\b/, 'speshul-weapon'],
  [/\b(?:\w*launcher\w*|\w*projector\w*|\w*catapult\w*|\w*bow\w*)\b/, 'chukk'],
  [/\b(?:\w*gun\w*|\w*rifle\w*|\w*bolter\w*|\w*carbine\w*|\w*stubber\w*)\b/, 'eavy-weapon'],
  [/\b(?:\w*psychic\w*|\w*witchfire\w*|\w*warp\w*|\w*smite\w*)\b/, 'wurr']
];

function matchGlyph(name: string, rules: readonly GlyphRule[]) {
  return rules.find(([pattern]) => pattern.test(name))?.[1];
}

export function weaponGlyphId(name: string, kind?: WeaponKind): string {
  const normalized = name.toLowerCase().replace(/[’']/g, '');
  const sharedGlyph = matchGlyph(normalized, shared);
  if (sharedGlyph) return sharedGlyph;
  if (kind === 'melee') return matchGlyph(normalized, melee) ?? 'dreg';
  if (kind === 'ranged') return matchGlyph(normalized, ranged) ?? 'dakka';
  return matchGlyph(normalized, melee) ?? matchGlyph(normalized, ranged) ?? 'speshul-weapon';
}
