import { useId, useState, type ReactNode } from 'react';
import { KeywordPopup } from '@/keyword-help/InlineKeywordText';
import { LinkedRules as InlineKeywordText } from '@/battle/roster-rule-definitions';
import { Info } from 'lucide-react';
import type { depot } from '@depot/core';

import { Sheet, Tag } from '@/components/ui';
import { getPopupAnchor, type PopupAnchor } from '@/components/ui/drawer/popup-anchor';
import { cx } from '@/utils/cx';
import { getProfileRule } from './get-profile-rule';
import { getWeaponRule } from './weapon-rules';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import { ModelReferencePortrait, WeaponReferencePortrait } from '@/unit-art/boyz-wargear';

export interface Explanation {
  type: 'explanation';
  title: string;
  subject?: string;
  value?: string;
  paragraphs: readonly string[];
  weaponName?: string;
  model?: { role: string; modelKey?: string; weapons?: string[] };
}

type ReferenceDetails =
  | Explanation
  | { type: 'stats' }
  | { type: 'profile'; keyword: string; weapon: string; weaponName?: string; ability: depot.Ability }
  | {
      type: 'keyword';
      keyword: string;
      weapon: string;
      weaponName?: string;
      description: string;
      restriction?: string;
      halfRange?: number;
    };

export type WargearReference = ReferenceDetails & { anchor: PopupAnchor };

export type OpenReference = (details: WargearReference) => void;

export function useWargearReference() {
  const [reference, setReference] = useState<WargearReference | null>(null);
  const [open, setOpen] = useState(false);

  const openReference: OpenReference = (details) => {
    setReference(details);
    setOpen(true);
  };

  return { openReference, reference, open, onClose: () => setOpen(false) };
}

export function ReferenceButton({
  details,
  openReference,
  className,
  children
}: {
  details: Explanation;
  openReference: OpenReference;
  className?: string;
  children: ReactNode;
}) {
  const label = [details.title, details.value, details.subject].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      className={cx('min-w-0 cursor-pointer rounded-xs focus-ring-primary hover:text-accent', className)}
      onClick={(event) => {
        event.stopPropagation();
        openReference({ ...details, anchor: getPopupAnchor(event) });
      }}
    >
      {children}
    </button>
  );
}

const CHIP =
  'tag-keyword max-w-full wrap-anywhere border-border-accent bg-surface-accent text-accent';

const WEAPON_STATS = [
  ['Range', 'The arrow marks shooting distance. Full bars show 12″ and half bars 6″. Crossed blades mark melee.'],
  ['A · Attacks', 'How many attack dice to roll before applying modifiers.'],
  ['BS · Ballistic Skill', 'The hit roll needed for a ranged attack.'],
  ['WS · Weapon Skill', 'The hit roll needed for a melee attack.'],
  ['S · Strength', 'Compare with the target’s Toughness to find the wound roll needed.'],
  ['AP · Armour Penetration', 'The modifier to the target’s armour saving throw.'],
  ['D · Damage', 'How many wounds an unsaved attack removes.']
];

const CORE_RULES = 'https://www.wahapedia.ru/wh40k11ed/the-rules/core-rules/#Core-Abilities';

interface WeaponKeywordProps {
  keyword: string;
  marker?: string;
  weapon: string;
  weaponName?: string;
  range: string;
  abilities: readonly depot.Ability[];
  openReference: OpenReference;
}

export function WeaponKeyword({
  keyword,
  marker,
  weapon,
  weaponName,
  range,
  abilities,
  openReference
}: WeaponKeywordProps) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const rule = getWeaponRule(keyword);
  const numericRange = range.match(/^(\d+(?:\.\d+)?)\s*["″]?$/);
  const details: ReferenceDetails | undefined = rule
    ? {
        type: 'keyword',
        keyword,
        weapon,
        weaponName,
        description: rule.description,
        restriction: rule.restriction,
        halfRange: rule.usesHalfRange && numericRange ? Number(numericRange[1]) / 2 : undefined
      }
    : undefined;
  const ability = details ? undefined : getProfileRule(keyword, abilities);
  const reference = details ?? (ability ? { type: 'profile' as const, keyword, weapon, weaponName, ability } : undefined);
  if (details?.type === 'keyword') return <>
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={marker ? `${keyword}, ${weapon}` : undefined}
      className={cx(marker ? 'weapon-marker' : CHIP, 'cursor-pointer focus-ring-primary')}
      onClick={event => { event.stopPropagation(); setTrigger(event.currentTarget); }}
    >
      {marker ?? keyword}
    </button>
    {trigger && <KeywordPopup title={keyword} trigger={trigger} close={() => setTrigger(null)}>
      {marker && <p>{weapon}</p>}
      <p>{details.description}</p>
      {details.restriction && <p>{details.restriction}</p>}
      {details.halfRange !== undefined && <p>{weapon} reaches half range at {details.halfRange}&Prime;.</p>}
    </KeywordPopup>}
  </>;
  if (!reference) {
    return (
      <ReferenceButton
        className={CHIP}
        openReference={openReference}
        details={{
          type: 'explanation',
          title: keyword,
          subject: weapon,
          weaponName,
          paragraphs: ['This keyword has no matching rule in the installed catalogue. Check the weapon profile and the rules for your edition before applying it.']
        }}
      >
        {keyword}
      </ReferenceButton>
    );
  }

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={cx(CHIP, 'cursor-pointer text-left hover:border-accent focus-ring-primary')}
      onClick={(event) => {
        event.stopPropagation();
        openReference({ ...reference, anchor: getPopupAnchor(event) });
      }}
    >
      {keyword}
    </button>
  );
}

export function StatReferenceButton({
  title,
  openReference
}: {
  title: string;
  openReference: OpenReference;
}) {
  return (
    <button
      type="button"
      aria-label={`${title} stat key`}
      aria-haspopup="dialog"
      className="inline-flex max-w-full items-center gap-1 rounded-xs text-left uppercase cursor-pointer hover:underline focus-ring-primary"
      onClick={(event) => {
        event.stopPropagation();
        openReference({ type: 'stats', anchor: getPopupAnchor(event) });
      }}
    >
      {title}
      <Info size={12} className="shrink-0" aria-hidden="true" />
    </button>
  );
}

export function WargearReferenceSheet({
  reference,
  datasheet,
  open,
  onClose
}: {
  reference: WargearReference;
  datasheet?: Pick<depot.Datasheet, 'factionSlug' | 'slug'>;
  open: boolean;
  onClose: () => void;
}) {
  const id = useId();
  const title =
    reference.type === 'explanation'
      ? reference.title
      : reference.type === 'stats'
        ? 'Weapon stat key'
        : reference.keyword;
  const model = reference.type === 'explanation' ? reference.model : undefined;
  const weapon = reference.type === 'stats' ? undefined : reference.weaponName;
  return (
    <div className="contents" onClick={(event) => event.stopPropagation()}>
      <Sheet
        open={open}
        onClose={onClose}
        anchor={reference.anchor}
        title={title}
        subtitle={
          reference.type === 'explanation' ? (
            [reference.subject, reference.value].filter(Boolean).join(' · ')
          ) : reference.type !== 'stats' ? (
            <Tag variant="secondary" size="sm" className="self-start">
              <WeaponIcon name={reference.weapon} weaponName={weapon} faction={datasheet?.factionSlug} />
              {reference.weapon}
            </Tag>
          ) : undefined
        }
        data-testid={`wargear-reference-${id}`}
      >
        <div className="flex flex-wrap items-start gap-4">
          {datasheet && (model || weapon) && (
            <div className="aspect-square w-28 shrink-0 empty:hidden sm:w-32">
              {model ? (
                <ModelReferencePortrait sheet={datasheet} {...model} />
              ) : weapon ? (
                <WeaponReferencePortrait sheet={datasheet} weapon={weapon} />
              ) : null}
            </div>
          )}
          <div className="min-w-[min(100%,16rem)] flex-1">
            {reference.type === 'explanation' ? (
              <div className="flex flex-col gap-2 text-sm leading-relaxed text-body">
                {reference.paragraphs.map((paragraph, index) => <p key={index}><InlineKeywordText plain html={paragraph} /></p>)}
                {datasheet && (
                  <a
                    className="self-start text-accent underline"
                    href={`/faction/${datasheet.factionSlug}/datasheet/${datasheet.slug}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Full datasheet (opens in a new tab)
                  </a>
                )}
              </div>
            ) : reference.type === 'profile' ? (
              <div className="flex flex-col gap-2 text-sm leading-relaxed text-body">
                {reference.ability.legend ? <p className="italic">{reference.ability.legend}</p> : null}
                <InlineKeywordText className="ability-rich-text" html={reference.ability.description} />
              </div>
            ) : reference.type === 'keyword' ? (
              <div className="flex flex-col gap-2 text-sm leading-relaxed text-body">
                <p>{reference.description}</p>
                {reference.restriction ? <p>{reference.restriction}</p> : null}
                {reference.halfRange !== undefined ? (
                  <p>
                    {reference.weapon} reaches half range at {reference.halfRange}&Prime;.
                  </p>
                ) : null}
                <a
                  className="self-start text-accent underline"
                  href={CORE_RULES}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  11th edition core abilities (opens in a new tab)
                </a>
              </div>
            ) : (
              <dl className="grid gap-2 text-sm leading-relaxed text-body">
                {WEAPON_STATS.map(([label, description]) => (
                  <div key={label}>
                    <dt className="font-semibold text-foreground">{label}</dt>
                    <dd>{description}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
