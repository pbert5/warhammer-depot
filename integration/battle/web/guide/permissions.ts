import type { Flow, GuideContext, Turn } from './steps';

type Activity = 'shoot' | 'charge';
const actions = '(shoot(?: and (?:declare a )?charge)?|(?:declare a )?charge)';
const moves = '(advanced?(?: or fell back)?|advancing|fell back(?: or advanced)?|falling back)';
const direct = new RegExp('\\b(?:(?:is|are|remains?) (?:still )?eligible to|can(?: still)?) ' + actions +
  ' (?:in (?:a|the) turn (?:in )?which (?:it|they)|even if (?:it|they) (?:has |have )?|after(?: it| they)?) ?' + moves + '\\b', 'gi');
const exception = new RegExp('\\b(?:that|this|the) (?:(advance(?:/fall[- ]back)?|fall[- ]back) )?move does not prevent ' +
  '(?:this|that|the|your) (?:unit|model|bearer) from being eligible to ' + actions + '\\b', 'gi');

function explicit(text: string, turn: Turn, activity: Activity) {
  const matches = (action: string, move: string) => action.toLowerCase().includes(activity)
    && (turn.move === 'advance' ? /advanc/i : /f(?:a|e)ll(?:ing)?[- ]back/i).test(move);
  for (const match of text.matchAll(direct)) {
    if (/\b(?:no|neither|never|cannot|not)\b[^.,;:]{0,65}$/i.test(text.slice(0, match.index))) continue;
    if (matches(match[1], match[2])) return true;
  }
  for (const match of text.matchAll(exception)) {
    // “That move” refers to the preceding selection, sometimes before a list of effects.
    const trigger = text.slice(0, match.index).match(/\b(advance(?:\/fall[- ]back)?|fall[- ]back) move\b(?!.*\bmove\b).{0,220}$/i);
    if (matches(match[2], match[1] || trigger?.[1] || '')) return true;
  }
  return false;
}

export function* permits(ctx: GuideContext, turn: Turn, activity: Activity): Flow<boolean> {
  if (turn.move !== 'advance' && turn.move !== 'fall-back') return false;
  const sources = [
    ...ctx.abilities.map(rule => ({ rule, source: rule.type || 'Datasheet' })),
    ...(ctx.leaderAbilities ?? []).map(rule => ({ rule, source: 'Leader' })),
    ...(ctx.enhancement ? [{ rule: ctx.enhancement, source: 'Enhancement' }] : []),
    ...(ctx.detachments ?? []).flatMap(detachment =>
      (detachment.abilities ?? []).map(rule => ({ rule, source: detachment.name })))
  ];
  for (const { rule, source } of sources) {
    // Riled up and Assault are handled separately by the normal activity checks.
    if (rule.name === 'Waaagh!') continue;
    const text = (rule.description ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\s+/gi, ' ').trim();
    if (!explicit(text, turn, activity)) continue;
    if (!ctx.attached && source !== 'Leader' && /while (?:this model|the bearer) is leading a unit/i.test(text)) continue;
    const move = turn.move === 'advance' ? 'advancing' : 'falling back';
    const answer = yield {
      phase: activity === 'shoot' ? 'Shooting' : 'Charge',
      title: 'Can you ' + activity + ' after ' + move + '?',
      body: source + ' · ' + rule.name + '. Check the affected unit, bearer and any costs or conditions. Does this exception apply now?',
      details: [{ label: rule.name, text }], options: ['Yes', 'No']
    };
    if (answer === 'Yes') return true;
  }
  return false;
}
