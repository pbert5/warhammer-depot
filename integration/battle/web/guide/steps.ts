import type { depot } from '@depot/core';
import type { AttackRow } from '../attacks';
import type { RuleContent } from '../roster-rules-text';

export interface GuideContext {
  sheet: depot.Datasheet;
  model: depot.Model | undefined;
  name: string;
  destroyed?: boolean;
  attached?: string;
  warning?: string;
  reference?: boolean;
  enhancement?: depot.Enhancement;
  detachments?: depot.Detachment[];
  withProfile?: (name: string) => GuideContext;
  unassigned?: string[];
  rows: AttackRow[];
  abilities: depot.Ability[];
  leaderAbilities?: depot.Ability[];
  passengers: string[];
  transport?: string;
  alive: number;
  starting: number;
  wounds?: number;
  damaged: boolean;
  stompa: boolean;
  waaagh: boolean;
  has: (keyword: string) => boolean;
  ability: (name: string) => boolean;
}

export type Move = 'stationary' | 'normal' | 'advance' | 'fall-back' | 'arrival' | 'embarked' | 'destroyed' | 'absent';

export interface Turn {
  fired?: boolean;
  opponent?: boolean;
  noShoot?: boolean;
  movementDamage?: number;
  wounds?: number;
  charged?: boolean;
  move: Move;
  engaged: boolean;
  shocked: boolean;
  riled: boolean;
  noCharge: boolean;
  action: boolean;
}

export interface Step {
  phase: string;
  title: string;
  body?: RuleContent;
  details?: { label: string; text: string }[];
  checks?: RuleContent[];
  options?: string[];
  number?: { min: number; max: number };
  done?: boolean;
}

export type Flow<T = void> = Generator<Step, T, string>;

export function* check(phase: string, title: string, body: RuleContent, ...checks: RuleContent[]): Flow {
  yield { phase, title, body, checks };
}

export function* choose<T extends string>(phase: string, title: string, options: readonly T[], body?: RuleContent): Flow<T> {
  return (yield { phase, title, options: [...options], body }) as T;
}

export function* ask(phase: string, title: string, body?: RuleContent): Flow<boolean> {
  return (yield* choose(phase, title, ['Yes', 'No'], body)) === 'Yes';
}

export function* number(phase: string, title: string, min: number, max: number, body?: RuleContent): Flow<number> {
  return Number(yield { phase, title, number: { min, max }, body });
}

export function validAnswer(step: Step, answer: string) {
  if (step.done) return false;
  if (step.options) return step.options.includes(answer);
  if (step.number) {
    return /^\d+$/.test(answer) && Number(answer) >= step.number.min && Number(answer) <= step.number.max;
  }
  return answer === '';
}
