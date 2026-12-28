import type { AttackRow } from '../attacks';
import { prose, term } from '../roster-rules-text';
import { ask, check, choose, number, type Flow, type GuideContext, type Turn } from './steps';
import { resolve, type Target } from './resolve';
import { reminders } from './abilities';
import { permits } from './permissions';

interface Volley extends Target { weapons: AttackRow[] }

function* carried(ctx: GuideContext, rows: AttackRow[]): Flow<AttackRow[]> {
  if (!ctx.unassigned?.length) return rows;
  const selected = new Set<string>();
  for (const row of rows) {
    if (!ctx.unassigned.includes(row.weaponId) || selected.has(row.weaponId)) continue;
    if (!(yield* ask(row.type === 'Ranged' ? 'Shooting' : 'Fight',
      `Does ${ctx.name} carry ${row.weaponName}?`,
      'The bearer is unknown. Check the miniature and its loadout. Confirm only the equipment assigned to this model.'))) {
      rows = rows.filter(item => item.weaponId !== row.weaponId);
    }
    selected.add(row.weaponId);
  }
  return rows;
}

function label(row: AttackRow) {
  return `${row.name} · ${row.type === 'Ranged' ? `↑ ${row.range}″` : 'Melee'} · ${row.baseAttacks} attacks${row.torrent ? ' · Torrent' : ''}`;
}

function* fire(ctx: GuideContext, turn: Turn, targets: Volley[], indirect: boolean, singleWeapon = false): Flow {
  const phase = targets[0]?.weapons[0]?.type === 'Melee' ? 'Fight' : 'Shooting';
  if (!targets.length) return;
  yield* check(phase, 'Lock in the targets',
    'Declare the whole unit before rolling. Resolve every weapon aimed at one target before switching to the next.',
    'Mark each target and note its starting size, range and visibility.');
  let hazards = 0;
  for (const target of targets) {
    for (const [i, row] of target.weapons.entries()) {
      if (row.keywords.some(k => /hazardous/i.test(k))) hazards += row.attackCount;
      if (i && !(yield* ask(phase, `Is ${target.label} still on the table?`,
        `Next up is ${row.name}. If the target was destroyed, the remaining attacks against it are lost.`))) {
        for (const other of target.weapons.slice(i + 1)) {
          if (other.keywords.some(k => /hazardous/i.test(k))) hazards += other.attackCount;
        }
        break;
      }
      yield* resolve(ctx, turn, row, target, indirect && row.keywords.some(k => /indirect fire/i.test(k)));
    }
  }
  if (hazards && singleWeapon) {
    yield* check(phase, 'Keep the Hazardous dice aside',
      `Add ${hazards}D6 to the unit’s pool. Resolve Hazardous once after all weapons in the unit have finished attacking.`);
    return;
  }
  if (hazards) {
    yield* check(phase, `Hazardous · ${hazards}D6`,
      'After the whole unit finishes attacking, add any Hazardous weapons used by the other models. Roll one die per selected weapon.',
      `Each 1 or 2 deals ${ctx.has('Vehicle') || ctx.has('Monster') ? '3 mortal wounds if every model is a Monster or Vehicle, otherwise 1' : '1 mortal wound'} to the unit.`);
    const lost = yield* number(phase, `Wounds lost by ${ctx.name}?`, 0, turn.wounds ?? 500, 'Record losses on the tracker separately.');
    if (turn.wounds !== undefined) {
      turn.wounds -= lost;
      if (!turn.wounds) turn.move = 'destroyed';
    }
  }
}

function* declareGun(ctx: GuideContext, turn: Turn, profiles: AttackRow[], targets: Volley[], indirect: boolean): Flow {
  const phase = 'Shooting';
  const first = profiles[0];
  let remaining = first.attackCount;
  const skip = 'Skip unused weapons';
  while (remaining > 0) {
    const options = profiles.map(label);
    const selected = yield* choose(phase,
      `Fire ${remaining > 1 ? `${remaining} × ` : ''}${first.weaponName}?`,
      [...options, skip],
      profiles.length > 1 ? 'Choose one profile per copy. Check the range before committing.' :
        first.keywords.some(k => /one shot/i.test(k)) ? 'One Shot. Only select unused copies, then mark them spent.' :
        'Use only weapons with a legal target. Skip this group if you are holding fire.');
    if (selected === skip) break;
    const row = profiles[options.indexOf(selected)];
    const split = remaining > 1 && (yield* ask(phase, 'Split these weapons?', 'You can send different copies to different targets, or hold some back.'));
    const copies = split ? yield* number(phase, 'How many copies go to this target?', 1, remaining - 1) : remaining;
    const visible = indirect && row.keywords.some(k => /indirect fire/i.test(k)) ? 'Visibility optional for Indirect Fire.' :
      'Check line of sight, Hidden, Obscuring and Lone Operative.';
    const legal = row.blast ? 'Blast cannot target an engaged unit.' :
      turn.engaged && !ctx.has('Monster') && !ctx.has('Vehicle') ? 'Only an enemy engaged with your unit.' :
      `Target an unengaged unit${turn.engaged ? ', one engaged with you' : ''} or an engaged Monster or Vehicle.`;
    const next = `Target ${targets.length + 1}`;
    const selectedTarget = yield* choose(phase, `Where will ${row.name} fire?`,
      [...targets.map(t => t.label), `${next} · new enemy`, 'No legal target'],
      `Measure up to ${row.range}″. ${visible} ${legal} Mark the enemy with its target number.`);
    if (selectedTarget !== 'No legal target') {
      let target = targets.find(t => t.label === selectedTarget);
      if (!target) {
        target = { label: next, weapons: [] };
        targets.push(target);
      }
      if (row.blast) target.engaged = false;
      const same = target.weapons.find(other => other.name === row.name && other.weaponId === row.weaponId);
      if (same) same.attackCount += copies;
      else target.weapons.push({ ...row, attackCount: copies });
    }
    remaining -= copies;
  }
}

export function* shooting(ctx: GuideContext, turn: Turn, weaponId?: string): Flow {
  let rows = ctx.rows.filter(row => row.type === 'Ranged' && (!weaponId || row.weaponId === weaponId));
  if (!rows.length || turn.noShoot || (turn.action && !ctx.has('Titanic'))) return;
  const exception = (turn.move === 'fall-back' || turn.move === 'advance' && !turn.riled) &&
    (yield* permits(ctx, turn, 'shoot'));
  if (turn.move === 'fall-back' && !exception) {
    yield* check('Shooting', 'Skip shooting', 'Falling Back prevents shooting without a rule allowing it.');
    return;
  }
  const large = ctx.has('Vehicle') || ctx.has('Monster');
  if (turn.engaged && !large) rows = rows.filter(row => row.closeQuarters && !row.blast);
  if (turn.move === 'advance' && !turn.riled && !exception) rows = rows.filter(row => row.keywords.some(k => /assault/i.test(k)));
  if (!rows.length || turn.engaged && turn.move === 'advance') {
    yield* check('Shooting', 'No eligible weapon', turn.engaged
      ? 'Close-quarters Shooting requires a legal weapon and no Advance.'
      : 'Only Assault weapons can fire after an Advance.');
    return;
  }
  if (weaponId) {
    yield* check('Shooting', `Resolve ${rows[0].weaponName}`,
      'Use the targets already declared for this weapon. Resolve other weapons separately and roll Hazardous once for the whole unit.',
      'I declared all targets before rolling and checked which weapons can fire together.');
  }
  if (!(yield* ask('Shooting', `Will ${ctx.name} fire?`, turn.engaged
    ? prose`Use ${term('close-quarters-shooting', 'Close-quarters Shooting')}.${large ? ' You can also target enemies outside this combat.' : ''}`
    : exception ? 'Use only the weapons allowed by the exception you confirmed.'
    : turn.move === 'advance' ? (turn.riled ? 'Riled up gives all your ranged weapons Assault.' : 'Only Assault weapons can fire.')
    : 'Choose whether to shoot. Select the unit only once this phase.'))) return;
  rows = yield* carried(ctx, rows);
  if (!rows.length) return;
  yield* reminders(ctx, 'Shooting');
  const indirect = !turn.engaged && turn.move !== 'advance' && rows.some(r => r.keywords.some(k => /indirect fire/i.test(k))) &&
    (yield* ask('Shooting', 'Use Indirect Shooting?', 'Only Indirect Fire weapons can target unseen units. Their hit rolls are restricted even against visible targets.'));
  if (!large && !turn.engaged && rows.some(r => r.closeQuarters) && rows.some(r => !r.closeQuarters)) {
    const sidearms = yield* choose('Shooting', 'Which weapons will you use?', ['Close-quarters weapons', 'Other weapons']);
    rows = rows.filter(r => r.closeQuarters === (sidearms === 'Close-quarters weapons'));
  }
  const targets: Volley[] = [];
  for (const id of new Set(rows.map(row => row.weaponId))) {
    yield* declareGun(ctx, turn, rows.filter(row => row.weaponId === id), targets, indirect);
  }
  turn.fired = targets.length > 0;
  yield* fire(ctx, turn, targets, indirect, !!weaponId);
}

export function* melee(ctx: GuideContext, turn: Turn): Flow {
  const rows = yield* carried(ctx, ctx.rows.filter(row => row.type === 'Melee'));
  if (!rows.length) return;
  const regular = rows.filter(row => !row.extra);
  const selected: AttackRow[] = [];
  if (regular.length > 1) {
    const options = regular.map(label);
    selected.push(regular[options.indexOf(yield* choose('Fight', 'Choose one melee weapon and profile', options))]);
  } else selected.push(...regular);
  for (const id of new Set(rows.filter(row => row.extra).map(row => row.weaponId))) {
    const extra = rows.filter(row => row.weaponId === id && row.extra);
    const options = extra.map(label);
    selected.push(extra.length === 1 ? extra[0] : extra[options.indexOf(yield* choose('Fight', 'Choose the Extra Attacks profile', options))]);
  }
  const targets: Volley[] = [];
  for (const row of selected) {
    const count = Number(row.baseAttacks);
    let left = count;
    const split = count > 1 && (yield* ask('Fight', `Split ${row.name} attacks?`,
      `You have ${count} attacks. Only split between enemies engaged with this model.${row.keywords.some(k => /cleave/i.test(k)) ? ' Splitting forfeits Cleave.' : ''}`));
    const used = new Set<Volley>();
    do {
      const choices = targets.filter(t => !used.has(t));
      const next = `Target ${targets.length + 1}`;
      const selectedTarget = yield* choose('Fight', `Declare a target for ${row.name}`,
        [...choices.map(t => t.label), `${next} · new enemy`],
        `Mark an enemy engaged with this model.${row.extra ? ' Extra Attacks are in addition to your main weapon.' : ''}`);
      let target = targets.find(t => t.label === selectedTarget);
      if (!target) {
        target = { label: next, weapons: [] };
        targets.push(target);
      }
      used.add(target);
      if (!split) { target.weapons.push(row); break; }
      const all = used.size > 1 && (left === 1 || (yield* ask('Fight', `Assign all ${left} remaining attacks here?`)));
      const n = all ? left : yield* number('Fight', 'How many attacks on this enemy?', 1, left - 1);
      target.weapons.push({ ...row, baseAttacks: String(n), keywords: row.keywords.filter(k => !/cleave/i.test(k)) });
      left -= n;
    } while (left > 0);
  }
  yield* fire(ctx, turn, targets, false);
}
