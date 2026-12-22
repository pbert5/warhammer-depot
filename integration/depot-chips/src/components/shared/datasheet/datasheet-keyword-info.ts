export interface KeywordInfo {
  title: string;
  description: string;
}

const KEYWORD_DESCRIPTIONS: Record<string, string> = {
  BATTLELINE: 'This unit is Battleline. The army rules use this keyword for the Battleline unit limit.',
  CHARACTER: 'This unit can be selected as a Character when another rule refers to one.',
  INFANTRY: 'This unit is Infantry. Movement and other rules can refer to this keyword.',
  MONSTER: 'This unit is a Monster. Rules can refer to this keyword when selecting targets or applying effects.',
  VEHICLE: 'This unit is a Vehicle. Rules can refer to this keyword when selecting targets or applying effects.',
  PSYKER: 'This unit is a Psyker. Psyker-specific rules and abilities can refer to this keyword.',
  LEADER: 'This unit can be selected to join an eligible Bodyguard unit when the Leader rules allow it.',
  TRANSPORT: 'This unit can transport embarked units when its transport rules allow it.',
  'EPIC HERO': 'This unit is an Epic Hero. You cannot include more than one copy of the same Epic Hero datasheet in your army.',
  'DEDICATED TRANSPORT': 'This unit is a Dedicated Transport. It can be selected to transport another unit when the roster and transport rules allow it.',
  WALKER: 'This unit is a Walker. Rules can refer to this keyword when selecting targets or applying effects.'
};

export const getKeywordInfo = (keyword: string, faction: boolean): KeywordInfo => ({
  title: keyword,
  description:
    KEYWORD_DESCRIPTIONS[keyword.toUpperCase()] ??
    (faction
      ? 'This faction keyword identifies the army or faction this unit belongs to. Faction rules can refer to it when selecting units.'
      : 'This datasheet keyword identifies a characteristic of the unit. Rules and abilities can refer to it when selecting units or targets.')
});
