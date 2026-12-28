import { useShowN23 } from './edition-settings';
import { guideFor } from './gang-guide-data';
import { GuideProfile } from './gang-guide';
import { RelatedProfiles } from './profile-links';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Sheet } from '@/components/ui';
import { Glyph } from './glyph';
import { ContextButton } from './context';
import { EquipmentCard } from './equipment-card';
import { Credits } from '../gorkamunda/details';
import catalogue from './catalogue.json';
import { Profile, SkillButton } from './fighter-facts';
import { FighterGallery } from './fighter-gallery';
import { Picture } from './photos';
import {
  classicPrimary,
  classicSource,
  primarySkills,
  listOptions,
  modernCard,
  specialistFor,
  type ReferenceFighter
} from './fighter-reference-model';
import {
  goliathFighters,
  goliathVariant,
  shortName,
  type GoliathFighter,
  type Variant
} from './goliath-fighters';
import { recruitmentGear } from './goliath-equipment';
import { SubjectReference } from './subject-reference';
import { FighterRule } from './fighter-rule';

const link = 'focus-ring-primary cursor-pointer font-semibold text-accent hover:underline';
const heading = 'text-sm font-bold text-foreground';

export function useInspectFighter() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  return (fighter: { name: string; house: string }, variant?: Variant) => {
    const next = new URLSearchParams(params);
    next.set('fighter', fighter.name);
    next.set('house', fighter.house);
    if (variant) next.set('list', variant);
    else next.delete('list');
    const replacing = params.has('fighter');
    setParams(next, {
      replace: replacing,
      preventScrollReset: true,
      state: replacing ? location.state : { fromFighters: true }
    });
  };
}

export function FighterReference({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const name = params.get('fighter');
  const house = params.get('house');
  const inspect = useInspectFighter();
  const guide = guideFor(house ?? '');
  const selected = guide?.fighters.find((f) => f.name === name);
  // Explicit edition links from an existing roster must still open its saved profile.
  const showN23 = useShowN23();
  const classic = showN23 || params.get('edition') === '2023' ? catalogue.fighters : [];
  const fighter = [...classic, ...goliathFighters].find(
    (f) => f.name === name && (!house || f.house === house)
  );
  const close = () => {
    if (!fighter && !selected) return;
    if (location.state?.fromFighters) {
      navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    for (const key of ['fighter', 'house', 'list']) next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  return (
    <>
      {children}
      <Sheet
        open={!!fighter || !!selected}
        onClose={close}
        title={fighter ? shortName(fighter.name) : (selected?.name ?? '')}
        data-testid="fighter-reference"
        subtitle={
          selected
            ? house + ' · 2026'
            : fighter && (
                <span className="text-sm text-muted">
                  {'primary' in fighter ? '2026' : '2023'} ·{' '}
                  <Glyph kind="gang" name={fighter.house} /> {fighter.house} ·{' '}
                  <Glyph kind="fighter" name={fighter.name} role={fighter.role} /> {fighter.role}
                  <strong className="ml-2 whitespace-nowrap tabular-nums text-accent">
                    <Credits value={fighter.cost} />
                  </strong>
                  {'xp' in fighter && ' · ' + fighter.xp + ' XP'}
                </span>
              )
        }
      >
        {guide && selected && (
          <GuideProfile
            key={selected.name}
            guide={guide}
            selected={selected}
            onSelect={(name) => inspect({ name, house: guide.house })}
            openArmoury={(list) => setParams({ guide: guide.slug, list, topic: 'Armoury' })}
          />
        )}
        {fighter && (
          <FighterBody
            key={fighter.name}
            fighter={fighter}
            list={goliathVariant(params.get('list') ?? '')}
          />
        )}
      </Sheet>
    </>
  );
}

function FighterBody({ fighter: f, list }: { fighter: ReferenceFighter; list?: Variant }) {
  const inspect = useInspectFighter();
  const modern = 'primary' in f;
  const edition = modern ? '2026' : '2023';
  const classic = !modern && classicPrimary(f);
  const body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // A related fighter may be opened from the bottom of a long sheet.
    body.current?.parentElement?.scrollTo(0, 0);
  }, []);
  const card = modernCard(f);
  const sibling = !modern && specialistFor(f);
  const optional =
    !modern &&
    catalogue.equipment.filter(
      (item) =>
        item.edition === '2023' &&
        item.fighterTypes.includes(f.name) &&
        item.houses.includes(f.house)
    );
  return (
    <div ref={body} className="grid min-w-0 gap-4 text-sm text-body [overflow-wrap:anywhere]">
      <Profile {...f} edition={edition} />
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div>
          <h3 className={heading}>Starting loadout</h3>
          {f.equipment.length ? (
            <div className="flex flex-wrap gap-2">
              {f.equipment.map((name) => (
                <SubjectReference key={name} name={name} house={f.house} edition={edition} />
              ))}
            </div>
          ) : (
            <p>No equipment listed.</p>
          )}
        </div>
        <div>
          <h3 className={heading}>Starting skills</h3>
          {f.skills.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {f.skills.map((name) => (
                <SkillButton key={name} name={name} edition={edition} />
              ))}
            </div>
          ) : (
            !f.freeSkill && <p>No starting skills listed.</p>
          )}
          {f.freeSkill && (
            <p>Choose one free skill{modern || classic ? ' from a primary set' : ''}.</p>
          )}
        </div>
        <div className="sm:col-span-2">
          <h3 className={heading}>Primary skill sets</h3>
          {modern ? (
            <div className="flex flex-wrap gap-2">
              {f.primary.map((name) => (
                <SkillButton key={name} name={name} edition="2026" />
              ))}
            </div>
          ) : classic ? (
            <>
              <div>
                {classic.map((set, i) => (
                  <span key={set}>
                    {i > 0 && ' · '}
                    <SkillButton name={set} edition="2023" />
                  </span>
                ))}
              </div>
              <details>
                <summary className={link + ' py-2'}>Show all primary skills</summary>
                {classic.map((set) => (
                  <div className="mb-1" key={set}>
                    {primarySkills[set].map((name) => (
                      <SkillButton key={name} name={name} edition="2023" compact />
                    ))}
                  </div>
                ))}
                <p className="text-xs text-muted">
                  {classicSource(f)} · Skill Access · 2023 skill tables
                </p>
              </details>
            </>
          ) : (
            <p className="text-muted">Not listed in the 2023 starter catalogue.</p>
          )}
        </div>
        {f.rules.length > 0 && (
          <div className="sm:col-span-2">
            <h3 className={heading}>Special rules</h3>
            {f.rules.map((rule) => (
              <p key={rule}>
                <Glyph kind="rule" name={rule} />{' '}
                <FighterRule
                  name={rule}
                  subject={f.name}
                  edition={edition}
                  source={'url' in f ? f.url : undefined}
                />
              </p>
            ))}
          </div>
        )}
      </div>
      <FighterGallery name={card?.name ?? f.name} house={f.house} />
      {sibling && (
        <button
          type="button"
          className={link + ' flex items-center gap-3 text-left'}
          onClick={() => inspect(sibling)}
        >
          <Picture name={sibling.name} house={sibling.house} size="portrait" interactive={false} />
          <span>
            <Glyph kind="fighter" name={sibling.name} role={sibling.role} /> View {sibling.name} ·{' '}
            <Credits value={sibling.cost} /> →
          </span>
        </button>
      )}
      {optional && optional.length > 0 && (
        <Equipment house={f.house} edition="2023" title="2023 equipment options" items={optional} />
      )}
      {!modern && (
        <p className="text-xs text-muted">
          Munda Manager · 2023 starter profile. Check the full house list for additional equipment
          and restrictions.
        </p>
      )}
      {card && <GangVariants card={card} list={list} fromStarter={!modern} />}
      <RelatedProfiles
        fighter={f}
        house={f.house}
        inspect={inspect}
        skip={
          card
            ? [
                card.name,
                ...listOptions(card).flatMap((o) => o.alternatives.map((other) => other.name))
              ]
            : []
        }
      />
    </div>
  );
}

function Equipment({
  title,
  items,
  house,
  edition
}: {
  title: string;
  house: string;
  edition: '2023' | '2026';
  items: { name: string; cost: number }[];
}) {
  return (
    <details className="rounded-sm border border-border-subtle px-3">
      <summary className={link + ' py-3'}>
        {title} · {items.length}
      </summary>
      <ul className="divide-y divide-border-subtle pb-2">
        {items.map((item) => (
          <li key={item.name}>
            <ContextButton
              className="flex w-full justify-between gap-3 py-1.5 text-left hover:underline"
              info={{
                title: item.name,
                subject: edition + ' · ' + house,
                value: item.cost + ' cr',
                details: <EquipmentCard item={item} house={house} edition={edition} />
              }}
            >
              <span>
                <Glyph kind="equipment" name={item.name} /> {item.name}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                <Credits value={item.cost} />
              </span>
            </ContextButton>
          </li>
        ))}
      </ul>
    </details>
  );
}

function GangVariants({
  card,
  list,
  fromStarter
}: {
  card: GoliathFighter;
  list?: Variant;
  fromStarter: boolean;
}) {
  const inspect = useInspectFighter();
  const options = listOptions(card);
  const active =
    options.find((o) => o.member && o.variant === list) ?? options.find((o) => o.member)!;
  const gear = recruitmentGear(card.name, active.variant, []);
  return (
    <section
      className="grid min-w-0 gap-2 border-t border-border-subtle pt-3"
      aria-label="2026 gang variants"
    >
      <h3 className="font-bold text-foreground">2026 · Gang variants</h3>
      {fromStarter && (
        <div className="grid gap-1">
          <button
            type="button"
            onClick={() => inspect(card)}
            className={link + ' min-h-9 text-left'}
          >
            <Glyph kind="fighter" name={card.name} role={card.role} /> Open 2026{' '}
            {shortName(card.name)} · <Credits value={card.cost} /> · {card.xp} XP →
          </button>
          <p>
            2026 primary sets ·{' '}
            {card.primary.map((name) => (
              <SkillButton key={name} name={name} edition="2026" compact />
            ))}
          </p>
        </div>
      )}
      {options.map((option) => (
        <div
          key={option.name}
          className="grid min-w-0 gap-2 rounded-sm border border-border-subtle p-2"
        >
          {option.member ? (
            <button
              type="button"
              aria-pressed={active === option}
              className={
                link +
                ' flex min-h-9 flex-wrap items-center justify-between gap-1 rounded-sm px-2 text-left aria-pressed:bg-surface-accent'
              }
              onClick={() => inspect(card, option.variant)}
            >
              <span>
                <Glyph kind="gang" name={option.name} /> {option.name}
              </span>
              <span className="text-xs">
                {option.limit || 'Available'}
                {active === option ? ' ✓' : ''}
              </span>
            </button>
          ) : (
            <p className="px-2 text-muted">
              <Glyph kind="gang" name={option.name} /> {option.name} · {shortName(card.name)}{' '}
              unavailable
            </p>
          )}
          {option.alternatives.map((other) => (
            <button
              type="button"
              key={other.name}
              onClick={() => inspect(other, option.variant)}
              className={link + ' flex items-center gap-3 text-left'}
            >
              <Picture name={other.name} house={other.house} size="portrait" interactive={false} />
              <span>
                <Glyph kind="fighter" name={other.name} role={other.role} /> {shortName(other.name)}{' '}
                · <Credits value={other.cost} /> →
                <span className="block text-xs text-muted">
                  {other.role} · {option.name}
                </span>
              </span>
            </button>
          ))}
        </div>
      ))}
      {active.variant === 'Unborn' && !card.role.includes('Beast') && (
        <p>Choose one additional secondary skill set when recruiting this Unborn fighter.</p>
      )}
      {card.name === "Goliath 'Zerker" && (
        <p>Mutated fists and bone spurs replace open fists at recruitment.</p>
      )}
      {card.name === 'Sumpkroc' && <p>Cannot carry additional equipment.</p>}
      {gear.length > 0 && (
        <Equipment
          house={card.house}
          edition="2026"
          title={active.name + ' · 2026 equipment options'}
          items={gear}
        />
      )}
      <a className={link + ' py-1 text-xs'} href={card.url} target="_blank" rel="noreferrer">
        {card.page < 49 ? 'The House of Chains' : 'Gangs of the Underhive'} · p. {card.page} ↗
      </a>
    </section>
  );
}
