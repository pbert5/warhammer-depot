// Short N26 weapon-trait reminders, written for the equipment browser rather
// than as a replacement for the rulebook. Checked against the N26 reference
// pages and weapon-trait listings at the source below (accessed 2026-12-24).
export const modernTraitsSource = 'https://www.necroraw.com.ru/docs/n26';

/**
 * N26 trait names are normalized to lowercase and omit their printed value:
 * `Rapid Fire (2)` is looked up as `rapid fire`, for example. `{value}` is
 * replaced by the card with the value in parentheses when that is useful.
 */
export const modernTraits: Record<string, string> = {
  ammo:
    'After firing, roll the Ammo die shown in the profile. Meet the printed target (such as 4+) to keep the weapon ready; fail and it is Out of Ammo. Rapid Fire ammo symbols add their own Ammo checks.',
  backstab:
    'Improve the attack’s Armour Penetration by 1 when the target is not within the attacker’s vision arc.',
  blast:
    'Place the printed Blast marker at the target point. A failed hit scatters it; every fighter touched by the final marker is hit.',
  blaze:
    'After resolving a hit, roll the printed Blaze test (usually 5+). A blazing fighter must spend actions trying to extinguish it and cannot act normally until safe.',
  breaching:
    'The weapon can attack doors, scenery or objectives that have a Breaching rule, following the scenario’s breach instructions instead of a normal fighter attack.',
  combi:
    'Choose one of the weapon’s profiles when it fires. The two profiles track ammunition separately, but each profile follows its own Ammo rules.',
  concussive:
    'On a successful hit, apply the printed Concussive (X+) test or effect. It makes the target harder to act safely, so check the target number printed with the trait.',
  cursed:
    'A fighter hit by this weapon must pass a Willpower test or gain Insanity.',
  damage:
    'When the attack wounds, roll the printed number of Damage dice (or apply the printed Damage value) as part of resolving that hit.',
  drag:
    'If the target is wounded, move it directly toward the attacker until it contacts terrain or another base.',
  flash:
    'A hit forces an Initiative test. Failure leaves the target Blinded and unable to rely on its normal ready marker or Ballistic Skill until the effect ends.',
  gas:
    'Gas ignores armour saves. Resolve the Gas test against the target’s Toughness; a failed resistance roll can cause an Injury roll instead of a normal wound roll.',
  'graviton pulse':
    'Resolve the pulse against the target’s armour: the stronger the armour save, the more punishing the pulse. Use the profile’s printed AP, Damage and target instructions.',
  heavy:
    'A Heavy weapon is cumbersome: its profile or the action rules restrict movement and firing in the same activation. Check the weapon’s listed Shoot action before moving.',
  knockback:
    'If the attack meets the printed Knockback target (X+), push the target directly away. A fighter near an edge can be forced to test for a fall.',
  light:
    'A Light weapon can be used in close combat as a single attack. In N26 close combat, a Light weapon never rolls a Firepower die, even if it also has Rapid Fire.',
  limited:
    'This ammunition cannot be replenished during the battle. Once its profile is Out of Ammo, switch to another available profile or leave it unused.',
  melee:
    'This weapon is for close-combat attacks only; it cannot be selected for a normal Shoot action.',
  paired:
    'Paired weapons count as a dual Melee weapon when working out attacks. On a Charge, apply the N26 Paired bonus; Mounted fighters do not gain that bonus.',
  parry:
    'After the opponent rolls close-combat hits, discard one successful hit die before wound rolls. Each Parry weapon supplies one use for that Fight action.',
  'rad-phage':
    'After resolving the weapon’s successful hits, roll a D6; on 4+ the target suffers an additional Flesh Wound.',
  'rapid fire':
    'Roll the normal hit die plus up to the printed number of Firepower dice. Each bullet hole adds a hit, which can be split among eligible nearby targets. Each Ammo symbol requires an Ammo check; two failed checks in one attack jam the weapon for the battle.',
  scarce:
    'If this weapon fails an Ammo check, it is Out of Ammo for the rest of the battle and cannot be reloaded.',
  shock:
    'A natural 6 on the hit roll makes the wound roll succeed automatically; continue with saves and damage as normal.',
  shred:
    'On a natural 6 to wound, improve the attack’s Armour Penetration as specified by the profile’s Shred rule.',
  'single shot':
    'This profile can be fired only once per battle. After firing, mark it spent even if it misses; other profiles on the same weapon are unaffected.',
  smoke:
    'Smoke causes no hits or wounds. Mark the impact point; the smoke area blocks line of sight until it dissipates in the End phase.',
  template:
    'Place the Flame template from the weapon and hit every eligible fighter it covers. It does not use a normal hit roll and ignores cover in the template’s area.',
  toxin:
    'Instead of a wound roll, roll a D6 against the target’s Toughness (a natural 6 succeeds). A failure has no normal wound effect; apply any listed Toxin result on success.',
  unstable:
    'If the weapon’s Firepower or Ammo result shows the Unstable trigger, roll the Unstable test. A failed test harms the wielder and can take them Out of Action; resolve Ammo as well.',
  unwieldy:
    'This weapon needs both hands or equivalent support and normally makes its Shoot action a Double action. It also prevents using another weapon for the same attack.',
  web:
    'A fighter hit by a Web weapon is Webbed: it cannot act normally until it escapes using the relevant Strength or Agility test/action.',
};
