import type { AttackRow } from '../attacks';
import { getWeaponRule, normalizeWeaponKeyword } from '@/components/shared/wargear-table/weapon-rules';
import { ask, check, choose, number, type Flow, type GuideContext, type Turn } from './steps';

export interface Target {
  label: string;
  size?: number;
  toughness?: number;
  large?: boolean;
  cover?: boolean;
  plunging?: boolean;
  engaged?: boolean;
}

export function woundThreshold(strength: string, toughness: number) {
  const s = Number(strength);
  if (!s || !toughness) return undefined;
  if (s >= toughness * 2) return 2;
  if (s > toughness) return 3;
  if (s === toughness) return 4;
  if (s * 2 <= toughness) return 6;
  return 5;
}

const threshold = (value: number) => Math.max(2, Math.min(6, value));

export function diceTotal(base: string, copies: number, bonus: string, times: number) {
  const group = (value: string, count: number) => /^\d+$/.test(value)
    ? String(Number(value) * count) : count === 1 ? value : `${count} × (${value})`;
  const attacks = group(base, copies);
  if (!times || !bonus) return attacks;
  const extra = group(bonus, times * copies);
  const sum = Number(attacks) + Number(extra);
  return `${attacks} + ${extra}${Number.isFinite(sum) ? ` = ${sum}` : ''}`;
}

// A target is local to this run through the branch. Several weapon groups can
// reuse the same facts, even after casualties change the target's size.
export function* resolve(ctx: GuideContext, turn: Turn, row: AttackRow, target: Target, indirect = false): Flow {
  const ranged = row.type === 'Ranged';
  const phase = `${ranged ? 'Shooting' : 'Fight'} · ${target.label} · ${row.name}`;
  const rules: string[] = [];
  for (const raw of row.keywords) {
    const [name, qualifier] = normalizeWeaponKeyword(raw).split(':').map(s => s.trim());
    if (qualifier === 'NON-MONSTER/VEHICLE') {
      target.large ??= yield* ask(phase, 'Is the target a Monster or Vehicle?', 'Check the target’s keywords.');
      if (target.large) continue;
    } else if (qualifier && !(yield* ask(phase, `Does ${raw} apply?`, getWeaponRule(raw)?.restriction ?? 'Check the printed target restriction.'))) continue;
    if (!getWeaponRule(raw)) yield* check(phase, 'Check a weapon rule', `${raw} needs a manual check on the datasheet before you roll.`);
    rules.push(name);
  }
  const value = (key: string) => rules.find(rule => rule.startsWith(key + ' '))?.slice(key.length + 1);
  const blast = value('BLAST') ?? (row.blast ? '1' : '');
  const cleave = value('CLEAVE');
  const rapid = value('RAPID FIRE');
  const melta = value('MELTA');
  const half = (rapid || melta) && (yield* ask(phase,
    `Within ${Number(row.range) ? `${Number(row.range) / 2}″` : 'half range'} at declaration?`,
    [rapid && `Rapid Fire ${rapid} adds attacks per weapon.`, melta && `Melta ${melta} adds damage.`].filter(Boolean).join(' ')));
  const bonus = blast || cleave || (half && rapid) || '';
  if (blast || cleave) {
    target.size ??= yield* number(phase, 'How many models were in the target unit?', 1, 500,
      `Use the count at declaration. ${blast ? 'Blast' : 'Cleave'} adds ${bonus} per full five models per weapon.`);
  }
  const dice = diceTotal(row.baseAttacks, row.attackCount, bonus, blast || cleave ? Math.floor(target.size! / 5) : 1);
  let autoWounds = false;
  let needsRoll = true;
  if (row.torrent) {
    yield* check(phase, `${dice} automatic hits`, 'Torrent skips the hit roll. These hits cannot be critical.', 'Set out one wound die per hit.');
  } else {
    const reasons: string[] = [];
    let skill = parseInt(row.skill, 10);
    let adjustment = 0;
    let minimum = 2;
    if (ranged) {
      const covered = rules.includes('IGNORES COVER')
        ? yield* ask(phase, 'Does the target have Stealth?', 'Ignores Cover removes cover unless the target has Stealth.')
        : indirect || (target.cover ??= yield* ask(phase, 'Does the target have cover?',
          'Check every model. Each must be Infantry, Beasts or Swarm in terrain, or partly screened by terrain. Check Stealth too.'));
      if (covered) { skill++; reasons.push('Cover worsens BS by 1'); }
      if (!ctx.has('Aircraft') && !indirect) {
        target.plunging ??= yield* ask(phase, 'Does Plunging Fire apply?',
          `Look for a visible target with a model at ground level. ${ctx.has('Towering')
            ? 'Towering qualifies within 12″. Otherwise the shooter must be'
            : 'The shooter must be'} on terrain at least 3″ high. Exclude Aircraft.`);
        if (target.plunging) { skill--; reasons.push('Plunging Fire improves BS by 1'); }
      }
      if (!row.blast && !turn.engaged) {
        target.engaged ??= yield* ask(phase, 'Shooting an engaged Monster or Vehicle?',
          'An engaged Monster or Vehicle can be targeted with this weapon at −1 to hit.');
      }
      if (turn.engaged || target.engaged) {
        const exempt = turn.engaged && row.closeQuarters && (!ctx.has('Vehicle') && !ctx.has('Monster') ||
          (yield* ask(phase, 'Is this target engaged with your unit?')));
        if (!exempt) { adjustment--; reasons.push('Engaged shooting −1'); }
      }
      if (rules.includes('HEAVY') && !turn.engaged && turn.move !== 'arrival' &&
          (turn.move === 'stationary' || (yield* ask(phase, 'Did every model move 3″ or less without being set up this turn?')))) {
        adjustment++; reasons.push('Heavy +1');
      }
      if (indirect) {
        minimum = turn.move === 'stationary' && (yield* ask(phase, 'Can any friendly unit see the target?')) ? 4 : 6;
        reasons.push(`Indirect Fire needs an unmodified ${minimum}+ and forbids hit re-rolls`);
      }
    }
    if (ctx.damaged) { adjustment--; reasons.push('Damaged −1'); }
    const needed = Math.max(minimum, threshold(threshold(skill) - adjustment));
    yield* check(phase, `Roll ${dice} hit dice`,
      `${ranged ? 'BS' : 'WS'} ${row.skill}. ${reasons.length ? reasons.join('. ') + '. ' : ''}${rules.includes('PSYCHIC') ? 'Psychic can ignore modifiers. ' : ''}Apply any other active effects.`,
      `Keep ${Number.isFinite(needed) ? `${needed}+` : 'successful rolls'} after re-rolls. Natural 1s miss and natural 6s score critical hits.`);
    const lethal = rules.includes('LETHAL HITS');
    const sustained = value('SUSTAINED HITS');
    if (lethal || sustained) {
      const hits = yield* choose(phase, 'Which hits did you roll?', ['No hits', 'Ordinary only', 'Critical only', 'Both']);
      if (hits === 'No hits') return;
      if (hits !== 'Ordinary only') {
        if (sustained) yield* check(phase, `Sustained Hits ${sustained}`,
          `Add ${sustained} ordinary hit(s) per critical hit. These additional hits still roll to wound.`);
        if (lethal) {
          autoWounds = yield* ask(phase, 'Use Lethal Hits?', 'Set the chosen critical hits aside as automatic wounds. These cannot cause critical wounds.');
          if (autoWounds && hits === 'Critical only' && !sustained) needsRoll = yield* ask(phase, 'Any hits left to roll for?', 'Exclude the automatic wounds.');
        }
      }
    } else if (!(yield* ask(phase, 'Did any attacks hit?'))) return;
  }
  const damage = `${row.damage || 'printed Damage'}${half && melta ? ` + ${melta} from Melta` : ''}`;
  let mortals = false;
  let normal = autoWounds;
  if (needsRoll) {
    target.toughness ??= yield* number(phase, 'What is the target’s Toughness?', 1, 99, 'Use its current T, including active effects.');
    const wound = woundThreshold(row.strength, target.toughness);
    const lance = turn.charged && rules.includes('LANCE');
    const special = rules.filter(k => k.startsWith('ANTI-') || k === 'TWIN-LINKED')
      .map(k => getWeaponRule(k)?.description ?? k);
    yield* check(phase, `Roll to wound${wound ? ` · ${threshold(wound - (lance ? 1 : 0))}+` : ''}`,
      `Strength ${row.strength} against T${target.toughness}. ${lance ? 'Lance adds 1 to the roll. ' : ''}Roll once per remaining hit. Natural 1s fail and natural 6s critically wound. ${special.join(' · ')}`);
    if (rules.includes('DEVASTATING WOUNDS')) {
      const result = yield* choose(phase, 'Which wounds did you roll?', ['None', 'Normal only', 'Critical only', 'Both'],
        'Devastating Wounds bypass saves on critical wounds. Set those dice aside until after normal damage.');
      mortals = result === 'Critical only' || result === 'Both';
      normal ||= result === 'Normal only' || result === 'Both';
    } else normal ||= yield* ask(phase, 'Did any attacks wound?');
  }
  if (normal) {
    yield* check(phase, 'Your opponent rolls saves',
      `Group matching W, Sv and InSv together. Each Character is its own group. Wounded groups go first within each category, Characters last.${rules.includes('PRECISION') ? ' ' + getWeaponRule('Precision')?.description : ''}`,
      `Declare group order, then roll one D6 per wound${autoWounds ? ', including automatic wounds' : ''}.`);
    if (yield* ask(phase, 'Does any save fail?',
      `Read lowest dice first. A natural 1 fails. Meet the current group’s armour save after applying AP ${row.ap || '0'}, or its invulnerable save without AP. Switch groups as each is destroyed.`)) {
      yield* check(phase, `Inflict ${damage} per failed save`,
        'Resolve one at a time, starting with an injured model in the group. Roll variable damage separately. Check Feel No Pain for each lost wound. Excess damage from one attack is lost.',
        'Remove casualties and finish the remaining save dice in order.');
    }
  }
  if (mortals) yield* check(phase, 'Apply Devastating Wounds',
    `Each critical wound inflicts ${damage} mortal wounds on one model. Discard excess from that critical wound.`);
}
