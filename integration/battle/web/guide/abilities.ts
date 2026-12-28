import type { depot } from '@depot/core';
import type { GuideContext, Step } from './steps';

type Phase = 'Setup' | 'Command' | 'Movement' | 'Shooting' | 'Charge' | 'Fight' | 'Defense' | 'Destroyed' | 'End of turn';
type Rule = { name: string; source: string; text: string; type?: string; parameter?: string };

// Keep list items and table cells distinct. The result is rendered as text only.
function readable(html = '') {
  return html.replace(/<li\b[^>]*>/gi, ' • ').replace(/<\/?(?:br|p|div|tr|td|th|ul)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '').replace(/&nbsp;|&#160;/gi, ' ').replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;/gi, '’').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
}

const handled = /^(?:Damaged|Deadly Demise|Deep Strike|Feel No Pain|Fights First|Hover|Leader|Support|Super-heavy Walker|Waaagh!)$/i;

// Match a simple keyword subject such as "friendly Orks Walker unit (excluding Titanic units)".
// Leave conditional or mixed subjects to the player instead of inferring eligibility.
function relevantSubject(ctx: GuideContext, text: string) {
  const subjects = [...text.matchAll(/\b[Ff]riendly ((?:[A-Z][\w’'/-]* ){1,6})(?:units?|models?)\b(?: \(excluding ([\w’'/-]+) units?\))?/g)];
  if (!subjects.length || ctx.attached) return true;
  return subjects.some(([, subject, excluded]) => {
    if (excluded && ctx.has(excluded)) return false;
    const words = subject.trim().split(' ');
    return subject.trim().split('/').some(keyword => ctx.has(keyword))
      || words.every(word => word.split('/').some(keyword => ctx.has(keyword)))
      || words.some((_, i) => ctx.has(words.slice(0, i).join(' ')) && ctx.has(words.slice(i).join(' ')));
  });
}

function* rules(ctx: GuideContext): Generator<Rule> {
  for (const entry of ctx.abilities) {
    if (handled.test(entry.name) || (ctx.stompa && /^(?:Idol of Belligerence|Waaagh! Effigy)$/i.test(entry.name))) continue;
    const text = readable(entry.description);
    if (!ctx.attached && !ctx.reference && /^(?:while|when) (?:this model|the bearer) is leading a unit/i.test(text)) continue;
    // The source leaves its model column blank even on mixed-profile units.
    // Do not infer a specific bearer from a name mentioned in the rule.
    const scope = ctx.sheet.models?.length > 1 && entry.type === 'Datasheet'
      ? 'Unit rule · check which models qualify' : entry.type || 'Datasheet';
    yield { ...entry, source: scope + ' · ' + ctx.sheet.name, text };
  }
  for (const entry of ctx.leaderAbilities ?? []) {
    yield { ...entry, source: 'Attached · ' + ctx.attached, text: readable(entry.description) };
  }
  if (ctx.enhancement) {
    const entry = ctx.enhancement;
    yield { ...entry, source: 'Enhancement · ' + entry.detachment, text: readable(entry.description) };
  }
  for (const detachment of ctx.detachments ?? []) {
    for (const entry of detachment.abilities ?? []) {
      const text = readable(entry.description);
      if (relevantSubject(ctx, text)) yield { ...entry, source: 'Detachment · ' + detachment.name, text };
    }
  }
}

function turnMatches(owner: string | undefined, opponent: boolean) {
  if (/opponent/i.test(owner ?? '')) return opponent;
  if (owner?.toLowerCase() === 'your') return !opponent;
  return true;
}

// Route a reminder, never a modifier. Prefer stated timing over words in the effect.
function timing(rule: Rule, phase: Phase, opponent: boolean): boolean | undefined {
  const { name, text } = rule;
  if (rule.type === 'Core') {
    if (/^(Scouts|Infiltrators)$/i.test(name)) return phase === 'Setup';
    if (/^(Stealth|Lone Operative)$/i.test(name)) return phase === 'Shooting' && opponent;
    if (name === 'Firing Deck') return phase === 'Shooting' && !opponent;
  }
  const explicit = [...text.matchAll(/\b(your opponent[’']s|opponent[’']s|your|either player[’']s|the)?\s*\b(Command|Movement|Shooting|Charge|Fight)(?: or (Command|Movement|Shooting|Charge|Fight))? phases?\b/gi)]
    .filter(match => !/until (?:the )?end of\s*$/i.test(text.slice(0, match.index)));
  if (explicit.length) return explicit.some(([, owner, first, second]) =>
    turnMatches(owner, opponent) && [first.toLowerCase(), second?.toLowerCase()].includes(phase.toLowerCase()));
  const end = text.match(/\bat the end of (your opponent[’']s|your|either player[’']s|the) turn\b/i);
  if (end) return phase === 'End of turn' && turnMatches(end[1], opponent);
  if (/\b(?:is destroyed|would be destroyed|on its destruction|before removing this model)\b/i.test(text)) return phase === 'Destroyed';
  if (/\b(?:during deployment|before the battle|start of the (?:first battle round|battle\b(?! round))|muster(?:ing)? your army|redeploy)\b/i.test(text)) return phase === 'Setup';
  if (/\b(?:start of (?:the|each) battle round|battle[- ]shock (?:roll|test)|gain \d+\s*CP)\b/i.test(text)) return phase === 'Command';
  if (/\b(?:attacks? (?:that )?targets? (?:this|the bearer|a friendly|an? \w+ unit from your army)|attack is allocated|saving throws?|armour saves?|InSv|invulnerable save|Feel No Pain|would lose a wound)\b/i.test(text)) return phase === 'Defense';
  const move = /\b(?:normal move|advance (?:move|roll)|fall[- ]back move|disembark|embark|move characteristic|movement characteristic|can move)\b/i.test(text);
  const charge = /\b(?:charge rolls?|declare a charge|selected to charge|ends a charge move)\b/i.test(text);
  const ranged = /\b(?:ranged (?:weapons?|attacks?)|selected to shoot|eligible to shoot|has shot)\b/i.test(text);
  const melee = /\b(?:melee (?:weapons?|attacks?)|selected to fight|has fought|pile[- ]in|consolidat(?:e|ion)|made a charge move)\b/i.test(text);
  if (move || charge || ranged || melee) {
    return phase === 'Fight' && melee || !opponent && (phase === 'Movement' && move || phase === 'Charge' && charge || phase === 'Shooting' && ranged);
  }
  if (/\b(?:attacks?|hit rolls?|wound rolls?|shoot or fight)\b/i.test(text)) return phase === 'Fight' || phase === 'Shooting' && !opponent;
  return undefined;
}

export function timingChecks(ctx: GuideContext) {
  return [...rules(ctx)].filter(rule => timing(rule, 'Setup', false) === undefined)
    .map(rule => ({ label: rule.name, text: rule.source + ' · ' + (rule.text || 'Check the datasheet.') }));
}

function tacticApplies(entry: depot.Stratagem, phase: Phase, opponent: boolean) {
  if (!turnMatches(entry.turn.split(' ')[0], opponent)) return false;
  if (entry.phase === 'Any phase') {
    const when = readable(entry.description).split(/TARGET:/i)[0];
    if (/destroyed/i.test(when)) return phase === 'Destroyed';
    if (/battle[- ]shock/i.test(when)) return phase === 'Command';
    if (/attacked|targets?|wounds?|damage|saving throw/i.test(when)) return phase === 'Defense';
    return !['Setup', 'End of turn', 'Defense', 'Destroyed'].includes(phase);
  }
  return entry.phase.toLowerCase().split(/\s+/).includes(phase.toLowerCase());
}

export function* reminders(ctx: GuideContext, phase: Phase, opponent = false): Generator<Step, void, unknown> {
  const seen = new Set<string>();
  const label = opponent && phase !== 'Defense' && phase !== 'Destroyed' ? 'Enemy ' + phase : phase;
  for (const rule of rules(ctx)) {
    const key = rule.name + rule.text;
    if (seen.has(key)) continue;
    seen.add(key);
    const applies = timing(rule, phase, opponent);
    if (applies === false || (applies === undefined && phase !== 'Setup')) continue;
    const title = [rule.name, rule.parameter].filter(Boolean).join(' ');
    const long = rule.text.length > 230;
    const preview = long ? rule.text.slice(0, 210).replace(/\s+\S*$/, '') + '…' : rule.text;
    yield {
      phase: label, title,
      body: rule.source + ' · ' + (preview || 'Check the original rule on the datasheet.'),
      checks: [applies === undefined ? 'Check the source and note when this rule applies.' :
        long ? 'Open the full rule and check its conditions before applying any effect.' :
          'Check the trigger and any usage limit. Apply the effect only if eligible.'],
      details: long ? [{ label: 'Full rule · ' + title, text: rule.text }] : undefined
    };
  }
  const options = (ctx.detachments ?? []).flatMap(detachment =>
    (detachment.stratagems ?? []).filter(entry => ctx.sheet.stratagemIds?.includes(entry.id) && tacticApplies(entry, phase, opponent))
      .map(entry => ({ label: entry.name + ' · ' + entry.cpCost + ' CP · ' + detachment.name, text: readable(entry.description) })));
  if (options.length) yield {
    phase: label, title: 'Optional stratagems',
    body: 'Open a tactic to check its timing, target and cost. Check Battle-shock, available CP and use limits before spending any CP.',
    details: options
  };
}
