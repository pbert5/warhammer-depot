import { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { Card } from '@/components/ui';
import { gorkGear, type GorkGear, type GorkGearCategory } from './gork-gear';
import { gorkFighters } from './gork-fighters';
import { supplement } from './gork';
import { MobPhoto, portraitFor } from './gork-photos';
import { Glyph } from './glyph';
import { WeaponRangeMark } from './details';
import { weaponType } from '../necromunda/glyphs';
import { ContextButton } from '../necromunda/context';
import { modernTraits } from '../necromunda/traits-2026';
import { RuleText } from '../necromunda/rule-text';
import { traitParts, traitInfo } from '../necromunda/weapon-context';
import {
  EquipmentLayoutToggle,
  equipmentKindOrder,
  equipmentResultsClass,
  type EquipmentLayout
} from '../necromunda/equipment-layout';

type Props = { house: string; stock: GorkGear[] };

const categoryLabels: Record<GorkGearCategory, string> = {
  melee: 'Melee',
  pistol: 'Pistols',
  basic: 'Basic weapons',
  special: 'Special weapons',
  heavy: 'Heavy weapons',
  grenade: 'Grenades',
  wargear: 'Wargear',
  armour: 'Armour',
  mount: 'Mounts',
  pet: 'Pets'
};

export const gorkEquipmentKind = (category?: GorkGearCategory) =>
  category === 'armour'
    ? 'Armour'
    : category && ['melee', 'pistol', 'basic', 'special', 'heavy', 'grenade'].includes(category)
      ? 'Weapons'
      : 'Wargear';

const profileStatInfo: Record<string, string> = {
  D: 'Damage. The number of Wounds lost when this attack causes damage.',
  SR: 'Short range. Targets within this distance are at short range.',
  LR: 'Long range. This is the maximum listed range for the weapon.',
  S: 'Strength. Compare this attack Strength with the target’s Toughness.',
  AP: 'Armour penetration. Apply this modifier to the target’s armour save.',
  L: 'Lethality. Apply the attack’s lethality when resolving damage and injuries.'
};

const statPattern = /^(SR|LR|AP|S|L|D)(?:\s*[-−–+×x]?(?:\d+D)?\d+["″]?|\s*[-−–])?$/;

export function profileParts(detail: string) {
  // Split only at complete stat tokens. Keep mode names, multi-word traits and prose intact.
  return detail
    .split(
      /[,;·]\s*|\.\s+|\s*(\b(?:(?:SR|LR|L|D)\d+|AP\s*[-−–]?\d*|S(?:[+×x]?\d+(?:D\d+)?["″]?)?))(?=\s|$|[.,;·])/
    )
    .map((part) => part?.trim())
    .filter(Boolean);
}

export function GorkProfile({
  item,
  subject
}: {
  item: Pick<GorkGear, 'category' | 'detail'> & Partial<Pick<GorkGear, 'name' | 'page'>>;
  subject?: string;
}) {
  const type = weaponType({ kind: 'equipment', name: '', category: item.category });
  const context = 'Gorkamunda · N26 · ' + (subject ?? item.name ?? item.category);
  if (!type && item.category !== 'pet') return <RuleText text={item.detail} edition="2026" />;
  const parts = profileParts(item.detail);
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-1">
      {type && <WeaponRangeMark melee={type === 'melee'} />}
      {parts.map((part, index) => {
        const key = statPattern.exec(part)?.[1];
        const source = supplement + '#page=' + (item.page ?? 30);
        const rule = Object.hasOwn(modernTraits, traitParts(part).key)
          ? traitInfo(part, '2026', parts)
          : part === 'Shokk'
            ? {
                source: supplement + '#page=39',
                details:
                  'The Bigmek must pass Intelligence or waste the shot. Roll 2D6 Strength and D3 Damage before rolling to hit. Use both results for everyone hit. Double 1 takes the Bigmek Out of Action after the shot. Double 6 gives AP −3.'
              }
            : key
              ? {
                  source,
                  details:
                    part.endsWith('"') && part.startsWith('S')
                      ? 'Multiply the bearer’s Strength by the listed factor for maximum range in inches.'
                      : profileStatInfo[key]
                }
              : undefined;
        if (!rule)
          return (
            <span key={index}>
              <RuleText text={part} edition="2026" />
            </span>
          );
        return (
          <ContextButton
            key={index}
            className="min-h-7 px-0.5 font-mono text-xs text-accent underline decoration-dotted underline-offset-2"
            info={{ ...rule, title: part, subject: context }}
          >
            {part}
          </ContextButton>
        );
      })}
    </span>
  );
}

const models: Record<string, string> = {
  'Shokk Attackgun': 'big-mek-with-shokk-attack-gun.jpg',
  'Kustom Forcefield': 'big-mek-with-kustom-force-field.webp',
  'Grot Whip': 'runtherd-with-whip.webp',
  'Grot Zappa': 'runtherd-with-zappa.webp',
  'Weirdboy Stave': 'weirdboy.jpg',
  'Bomb Squig': 'bomb-squig.webp',
  'Grappling Hook': 'grot-kommando.webp',
  'Squig Hog': 'squighog-boyz/02-squighog-boy-caef7b7419.webp',
  'War Squig': 'squig-hopper.webp',
  Warbike: 'warbiker.webp',
  Powerklaw: 'nob-with-power-klaw.webp',
  Killsaw: 'meganob-with-killsaws.jpg',
  'Mega Armour': 'warboss-in-mega-armour.jpg',
  'Rokkit Pack': 'stormboy-with-rokkit-pack.webp',
  'Tank Hammer': 'breaka-boyz/04-breaka-boy-tankhammer-31c8b4d635.webp',
  'Rokkit Launcha': 'tankbustas/02-tankbusta-busta-rokkit-launcha-639ce205b2.webp',
  Burna: 'burna-boy.webp',
  Banna: 'nob-with-banna.webp',
  'Big Shoota': 'ork-boy-with-big-shoota.webp',
  'Kustom Mega-Blasta': 'mek-with-kustom-mega-blasta.webp',
  'Auxiliary Kombi Rokkit': 'nob-with-kombi-rokkit.webp',
  Chainchoppa: 'ork-boy-with-chainchoppa.webp',
  'Big Choppa': 'nob-with-big-choppa.webp',
  Choppa: 'ork-boy-with-slugga-and-choppa.webp',
  Slugga: 'ork-boy-with-slugga-and-choppa.webp',
  Shoota: 'ork-boy-with-shoota.webp',
  'Grot Blasta': 'gretchin/05-gretchin-b29b4f9b96.webp',
  'Grot Slugga': 'gretchin/03-gretchin-44ac061b65.webp',
  'Grot Shoota': 'gretchin/02-gretchin-c96c721285.webp',
  'Grot Shiv': 'gretchin/07-gretchin-cc12842ca1.webp',
  Shiv: 'gretchin/03-gretchin-44ac061b65.webp',
  Stikkbomb: 'gretchin/04-gretchin-2c0b96e417.webp',
  'Ammo Runt': 'ammo-runt.webp',
  'Squig Prod': 'goblin-with-squig-prod.webp'
};

function GearCard({ item, house }: { item: GorkGear; house: string }) {
  const [expanded, setExpanded] = useState(false);
  const users = gorkFighters.filter(
    (f) => f.house === house && gorkGear(house, f.name).some((i) => i.name === item.name)
  );
  const model = item.category === 'pet' ? portraitFor(item.name) : models[item.name];
  const fallback = (
    <span className="grid size-11 shrink-0 place-items-center rounded-sm border border-border-subtle bg-surface-card text-accent">
      <Glyph kind="equipment" name={item.name} category={item.category} className="size-6" />
    </span>
  );
  return (
    <Card
      className="group grid min-w-0 overflow-hidden border-border-subtle transition-shadow hover:shadow-md"
      padding="none"
    >
      <div className="flex min-w-0 items-center gap-2 bg-surface-muted px-2 pt-2">
        {model ? (
          <MobPhoto
            model={model}
            name={item.name}
            className="size-11 shrink-0 rounded-sm"
            fallback={fallback}
          />
        ) : (
          fallback
        )}
        <div className="min-w-0 flex-1">
          <p className="type-label text-accent">{categoryLabels[item.category]}</p>
          <h3 className="text-sm font-bold text-foreground [overflow-wrap:anywhere]">
            <ContextButton
              className="min-h-7 text-left text-accent hover:underline"
              label={item.name}
              info={{
                title: item.name,
                subject: `Gorkamorkamunda ’26 · ${categoryLabels[item.category]}`,
                value: `${item.cost} Teef`,
                details: (
                  <div className="grid gap-2">
                    <p className="font-mono text-sm">
                      <GorkProfile item={item} />
                    </p>
                    {item.restriction && (
                      <p>
                        <strong>Restriction.</strong> {item.restriction}
                      </p>
                    )}
                    <p>
                      Available to{' '}
                      {users.map((f) => f.name).join(', ') || 'eligible models on the mob list'}.
                    </p>
                  </div>
                ),
                source: `${supplement}#page=${item.page}`
              }}
            >
              {model && (
                <>
                  <Glyph kind="equipment" name={item.name} category={item.category} />{' '}
                </>
              )}
              {item.name}
            </ContextButton>
          </h3>
        </div>
        <p className="shrink-0 text-right text-xs font-bold tabular-nums text-foreground">
          {item.cost} Teef
        </p>
      </div>
      <div className="px-2 pb-1 font-mono text-xs leading-relaxed text-body">
        <GorkProfile item={item} />
      </div>
      <details
        open={expanded}
        onToggle={(e) => setExpanded(e.currentTarget.open)}
        className="group/details min-w-0 border-t border-border-subtle px-2 py-1"
      >
        <summary className="focus-ring-primary flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-accent [&::-webkit-details-marker]:hidden">
          <span>Profile and restrictions</span>
          <span
            aria-hidden="true"
            className="text-base transition-transform group-open/details:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="mt-3 grid gap-2 text-sm">
          {item.restriction && <strong className="text-accent">{item.restriction}</strong>}
          {item.category === 'pet' ? (
            <p className="text-xs text-muted">
              Recruit this pet as a fighter and assign its owner.
            </p>
          ) : (
            <p className="text-xs leading-relaxed text-muted">
              Available to{' '}
              {users.map((fighter, index) => (
                <span key={fighter.name}>
                  {index > 0 && ', '}
                  <Glyph kind="fighter" name={fighter.name} role={fighter.role} /> {fighter.name}
                </span>
              ))}
            </p>
          )}
          <a
            className="focus-ring-primary inline-flex w-fit items-center gap-1 text-xs font-bold text-accent underline"
            href={`${supplement}#page=${item.page}`}
            target="_blank"
            rel="noreferrer"
          >
            Supplement p. {item.page} <ExternalLink size={12} aria-hidden="true" />
          </a>
        </div>
      </details>
    </Card>
  );
}

export function Armoury({ house, stock }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GorkGearCategory | ''>('');
  const [layout, setLayout] = useState<EquipmentLayout>('list');
  const categories = useMemo(() => [...new Set(stock.map((item) => item.category))], [stock]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return stock
      .filter(
        (item) =>
          (!category || item.category === category) &&
          (!needle ||
            [item.name, item.category, item.detail, item.restriction]
              .join(' ')
              .toLowerCase()
              .includes(needle))
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [category, query, stock]);
  const grouped = useMemo(() => {
    const groups = new Map<string, GorkGear[]>();
    filtered.forEach((item) => {
      const kind = gorkEquipmentKind(item.category);
      const entries = groups.get(kind) ?? [];
      entries.push(item);
      groups.set(kind, entries);
    });
    return [...groups.entries()].sort(([a], [b]) => equipmentKindOrder(a) - equipmentKindOrder(b));
  }, [filtered]);
  return (
    <section aria-label={`${house} armoury`} className="grid min-w-0 gap-4">
      <Card className="grid gap-3 border-border-accent bg-surface-accent/30" padding="md">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="type-label text-accent">
              Gorkamorkamunda ’26 · <Glyph kind="gang" name={house} /> {house}
            </p>
            <h2 className="mt-1 text-xl font-bold text-foreground">Mob armoury</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">
              Select an item for its profile and eligible fighters. Photos show representative
              models.
            </p>
          </div>
          <div className="flex min-w-0 flex-wrap items-start gap-3 text-right">
            <EquipmentLayoutToggle layout={layout} onLayout={setLayout} />
            <div>
              <p className="type-label">Available entries</p>
              <p className="text-2xl font-bold tabular-nums text-foreground">{filtered.length}</p>
            </div>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
          <label className="relative block">
            <span className="sr-only">Search Equipment</span>
            <Search
              size={17}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              className="input-base pl-9"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search weapons, wargear, restrictions…"
            />
          </label>
          <label className="sr-only" htmlFor="gork-armoury-category">
            Equipment category
          </label>
          <select
            id="gork-armoury-category"
            className="input-base sm:w-48"
            value={category}
            onChange={(event) => setCategory(event.target.value as GorkGearCategory | '')}
          >
            <option value="">All categories</option>
            {categories.map((value) => (
              <option value={value} key={value}>
                {categoryLabels[value]}
              </option>
            ))}
          </select>
        </div>
      </Card>
      {filtered.length ? (
        <div className="grid min-w-0 gap-5">
          {grouped.map(([kind, entries]) => (
            <section key={kind} aria-label={kind} className="grid min-w-0 gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="type-label text-accent">{kind}</h3>
                <span className="type-label">{entries.length}</span>
              </div>
              <div className={equipmentResultsClass(layout)}>
                {entries.map((item) => (
                  <GearCard key={item.name} item={item} house={house} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Card padding="md">
          <p className="text-center text-sm text-muted">No armoury entries match “{query}”.</p>
        </Card>
      )}
    </section>
  );
}

export default Armoury;
