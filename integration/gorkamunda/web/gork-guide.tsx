import { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Search } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { Glyph } from './glyph';
import { ContextButton } from '../necromunda/context';
import { GorkText } from './gork-text';

const PDF = 'https://gorkamorka.co.uk/uploads/gorkamunda-26.pdf';
const SITE = 'https://gorkamorka.co.uk';

type Entry = {
  title: string;
  page: number;
  tags: string[];
  text: string;
};

const entries: Entry[] = [
  {
    title: 'Mob rules and skill access',
    page: 5,
    tags: ['ork', 'skills', 'mob'],
    text: 'Choose Gork or Mork when creating the mob and keep that allegiance. Gorker Orks use Brawn and Combat primary, Shooting secondary. Morker Orks use Brawn and Cunning primary, Agility secondary. Slave Grots use Cunning primary and Shooting secondary, while Squig pets use Brawn primary and Agility secondary.'
  },
  {
    title: 'Warpaint',
    page: 5,
    tags: ['ork', 'warpaint', 'round'],
    text: 'Choose one colour for the mob. Once per battle at the start of a round, declare ’Ere We Go! Blue lets Orks re-roll 1s, Yellow improves Rapid Fire (1) to (2) and makes ranged weapons Reliable, Purple gives enemies −1 ranged Hit against Orks that did not move, Red gives +1 Movement and +1” on Dash, White adds one Injury die, and Black gives +1 Toughness. Slave Grots, Squigs and Vehicles never benefit.'
  },
  {
    title: 'Mob composition, promotion and succession',
    page: 6,
    tags: ['ork', 'leader', 'promotion'],
    text: 'Take exactly one Bossnob, up to two Nob-equivalent entries total, any Boyz and Yoofs, and at least one Runtherd per 1–3 Slave Grots. Slave Grots cannot outnumber Orks. A lost Bossnob is replaced by the surviving Nob with the most Skars. A lost Nob is replaced by the eligible Boy or Runtherd with the most Skars. Ties roll D6 + Strength. At 13 Skars a Yoof becomes a Boy and gains Specialist. Slave Grots never promote.'
  },
  {
    title: 'GRC rules and skill access',
    page: 17,
    tags: ['gretchin', 'skills', 'committee'],
    text: 'Rebel Grots use Cunning and Shooting primary, Agility and Savant secondary. Killa Kans use Shooting and Cunning primary, Brawn secondary. Snotling Swarms use Agility primary and Cunning secondary. Pet Squigs and Loyal Attack Squigs use Brawn primary and Agility secondary. Rebel Grot and Slave Grot remain separate keywords.'
  },
  {
    title: 'GRC composition and succession',
    page: 18,
    tags: ['gretchin', 'leader', 'promotion'],
    text: 'Take exactly one Head Honcho, up to two ordinary Kommittee members, and up to one additional Banna Wava. Head Honchos, ordinary Kommittee, Killa Kans and Snotling Swarms cannot outnumber Aktivists and Recruits combined. A lost Head Honcho is replaced by the highest-Skars Kommittee member. Ordinary vacancies promote the highest-Skars eligible Aktivist or Squigherder. No fighter promotes into Noizy Git or Banna Wava. At 13 Skars a Recruit becomes an Aktivist and gains Specialist. Killa Kans and Snotling Swarms never promote.'
  },
  {
    title: 'Scrap Prospectin’',
    page: 35,
    tags: ['campaign', 'scrap', 'action'],
    text: 'Exclude Beasts, Brutes and Snotling Swarms. Work within 1″ and collect at most one per fighter per battle. Place six Scrap tokens, or agree which wreckage can be prospected. Prospect is a Double that collects automatically. Scrounge is a Single that requires an Intelligence check. A fighter may carry one Scrap, cannot Dash while carrying it, and loses it when Out of Action. Sell surviving Scrap after Wrap-up for 2D3 × 10 Teef for Ork or Rebel Grot, and D3 × 10 Teef for Slave Grot.'
  },
  {
    title: 'Da Toof Fairy',
    page: 36,
    tags: ['campaign', 'teef', 'action'],
    text: 'Toof Extraktion is a Single action against a Seriously Injured enemy within 1”. Use Coup de Grace eligibility and opposed Strength. The same fighter cannot also use Coup de Grace on that target this activation. A success earns D3 × 5 Teef and leaves the target Seriously Injured. Each enemy can suffer one successful extraction per battle. It can replace a permitted Coup de Grace Free action.'
  },
  {
    title: 'Shared Side Jobs',
    page: 37,
    tags: ['campaign', 'side job'],
    text: 'The six replacement objectives are Teef Thief, Markin’ Territory, Oo Done Dat?!, Show ’Em Who’s Boss!, Settle Da Grudge and Da Scrap Grab. A side job’s special action only works for the assigned objective, and Beast, Brute, Swarm and Vehicle fighters cannot perform Mark Territory or Oo Done Dat?!.'
  },
  ...[
    [
      '1 · Teef Thief',
      'Make two successful extractions in one battle. Different fighters can contribute.'
    ],
    [
      '2 · Markin’ Territory',
      'Mark three distinct terrain features entirely outside your deployment zone. Spend a Double while touching or wholly on the feature. No check.'
    ],
    [
      '3 · Oo Done Dat?!',
      'Spend a Double wholly inside the enemy deployment zone. No terrain or check is needed.'
    ],
    [
      '4 · Show ’Em Who’s Boss!',
      'Your leader must seriously injure or take out at least one enemy and beat every other friendly fighter’s tally. Count each enemy once per attacker. Ties fail.'
    ],
    [
      '5 · Settle Da Grudge',
      'Take out an enemy who already took out one of your fighters this battle. Any friendly fighter can finish the job.'
    ],
    [
      '6 · Da Scrap Grab',
      'Collect more Scrap than your opponent. Include lost tokens in the count. A tie fails.'
    ]
  ].map(([title, text]) => ({ title, text, page: 37, tags: ['side job'] })),
  {
    title: 'Scarper!',
    page: 17,
    tags: ['gretchin', 'movement'],
    text: 'Before other End Phase effects, eligible Rebel Grots can move up to 3″ once per round. They can leave Engagement freely but cannot enter it and must end at least 1″ from enemies. Suppressed, Seriously Injured and Webbed fighters cannot move this way.'
  },
  {
    title: 'Never Outnumbered!',
    page: 17,
    tags: ['gretchin', 'crew'],
    text: 'If starting crew is capped, add up to two unselected Aktivists or Recruits before forming reinforcements. Take one of each if choosing two and both types remain. Never count these models twice.'
  },
  {
    title: 'Choose yer revolution',
    page: 17,
    tags: ['gretchin', 'philosophy'],
    text: 'Kollectivists can Group Activate for free while Active, even after starting Suppressed. Self-Preservationists impose −1 to hit on enemy long-range fire. Pick one for the campaign. Neither philosophy, Scarper! nor Never Outnumbered! applies to Killa Kans or Snotling Swarms.'
  },
  {
    title: 'Keywords',
    page: 38,
    tags: ['reference', 'keywords'],
    text: 'Keywords classify identities and permissions. ORK, BOSSNOB, NOB, BOY, YOOF, RUNTHERD and SLAVE GROT are Ork-mob identifiers. REBEL GROT, AKTIVIST, HEAD HONCHO, KOMMITTEE, NOIZY GIT, BANNA WAVA, RECRUIT and SQUIGHERDER identify GRC roles.'
  },
  {
    title: 'Shokk and vehicle references',
    page: 39,
    tags: ['reference', 'vehicle', 'shokk'],
    text: 'Before firing a Shokk Attackgun, the Bigmek makes an Intelligence check. On a pass roll 2D6 Strength and D3 Damage for the shot. Double 1 takes the Bigmek Out of Action after resolving the shot; double 6 gives AP -3. Use the vehicle and passenger pages for ramming and transport.'
  }
];

const d3 = () => Math.floor(Math.random() * 3) + 1;
const twoD3 = () => d3() + d3();

export function GorkGuide({
  house,
  section
}: {
  house: string;
  section: 'rules' | 'campaign' | 'reference';
}) {
  const [query, setQuery] = useState('');
  const [roll, setRoll] = useState<{ label: string; result: string }>();
  const [collector, setCollector] = useState<'Ork' | 'Rebel Grot' | 'Slave Grot'>(
    house === 'Gretchin Revolutionary Committee' ? 'Rebel Grot' : 'Ork'
  );
  const [scrapCount, setScrapCount] = useState(1);
  const filtered = useMemo(
    () =>
      entries.filter((entry) => {
        const category =
          section === 'rules'
            ? house === 'Ork Mobs'
              ? entry.page <= 10
              : entry.page === 17 || entry.page === 18
            : section === 'campaign'
              ? entry.page >= 35 && entry.page <= 37
              : entry.page >= 38;
        return (
          category &&
          `${entry.title} ${entry.text} ${entry.tags.join(' ')}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        );
      }),
    [query, section, house]
  );
  return (
    <section aria-label="Gorkamunda guide" className="grid gap-4">
      <Card padding="md" className="grid gap-3 border-border-accent bg-surface-accent/30">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="type-label text-accent">Gorkamorkamunda ’26</p>
            <h2 className="mt-1 text-xl font-bold text-foreground">
              <Glyph kind={section === 'rules' ? 'gang' : 'rule'} name={house} />{' '}
              {section === 'campaign'
                ? 'Campaign'
                : section === 'reference'
                  ? 'Keywords & special rules'
                  : house}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              A quick reference for the unofficial Gorkamorka supplement using the Necromunda N26
              Core Rules.
            </p>
          </div>
          <a
            href={PDF}
            target="_blank"
            rel="noreferrer"
            className="focus-ring-primary inline-flex items-center gap-1 text-sm font-bold text-accent underline"
          >
            <BookOpen size={16} aria-hidden="true" /> Full supplement{' '}
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
        <div className="grid gap-2 ">
          <label className="sr-only" htmlFor="gork-guide-search">
            Search guide
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              id="gork-guide-search"
              className="input-base pl-9"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search rules, actions, keywords…"
            />
          </div>
        </div>
      </Card>
      <div className="grid gap-2">
        {filtered.length ? (
          filtered.map((entry) => (
            <Card key={entry.title} padding="sm" className="grid gap-1">
              <div className="flex items-start justify-between gap-3">
                <h3>
                  <ContextButton
                    label={entry.title}
                    className="flex min-h-8 items-center gap-1 text-left font-bold text-foreground hover:text-accent"
                    info={{
                      title: entry.title,
                      subject: `Gorkamorkamunda ’26 · p.${entry.page}`,
                      details: <GorkText text={entry.text} />,
                      source: `${PDF}#page=${entry.page}`
                    }}
                  >
                    <Glyph kind="rule" name={entry.title} /> {entry.title}
                  </ContextButton>
                </h3>
                <a
                  className="shrink-0 text-xs font-mono text-accent underline"
                  href={`${PDF}#page=${entry.page}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  p.{entry.page}
                </a>
              </div>
              <p className="text-sm leading-6 text-body">
                <GorkText text={entry.text} />
              </p>
              <div className="flex flex-wrap gap-1">
                {entry.tags.map((tag) => (
                  <span key={tag} className="type-label rounded-xs bg-surface-muted px-1.5 py-0.5">
                    {tag}
                  </span>
                ))}
              </div>
            </Card>
          ))
        ) : (
          <p className="py-6 text-center text-sm text-muted">No guide entries match “{query}”.</p>
        )}
      </div>
      {section === 'campaign' && (
        <Card padding="md" className="grid gap-3">
          <div>
            <p className="type-label text-accent">Campaign desk</p>
            <h2 className="mt-1 text-lg font-bold text-foreground">
              Roll and plan without changing your roster
            </h2>
            <p className="mt-1 text-sm text-muted">
              These helpers are reminders for the table. They never update Teef, fighters, stash or
              vehicles automatically.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setRoll({
                  label: 'Scrounge',
                  result:
                    'Make an Intelligence check for the activating fighter. A pass collects one Scrap token.'
                })
              }
            >
              <Glyph kind="rule" name="Scrounge" /> Scrounge reminder
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const result = d3();
                setRoll({
                  label: 'Toof Extraktion reward',
                  result: `${result} × 5 Teef = ${result * 5} Teef — record only after a successful opposed Strength roll.`
                });
              }}
            >
              <Glyph kind="cost" name="Teef" /> Toof reward
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                const dice = Array.from(
                  { length: scrapCount },
                  collector === 'Slave Grot' ? d3 : twoD3
                );
                setRoll({
                  label: 'Scrap sale',
                  result: `${scrapCount} token${scrapCount === 1 ? '' : 's'} · (${dice.join(' + ')}) × 10 = ${dice.reduce((a, b) => a + b, 0) * 10} Teef after Wrap-up.`
                });
              }}
            >
              <Glyph kind="cost" name="Teef" /> Roll scrap sale
            </Button>
          </div>
          {roll && (
            <output
              className="rounded-sm border border-border-subtle bg-surface-muted p-3 text-sm"
              aria-live="polite"
            >
              <strong>{roll.label}</strong>
              <span className="ml-2 text-body">{roll.result}</span>
            </output>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              <span>
                <Glyph kind="fighter" name={collector} /> Scrap collector keyword
              </span>
              <select
                className="input-base"
                value={collector}
                onChange={(event) => setCollector(event.target.value as typeof collector)}
              >
                <option>Ork</option>
                <option>Rebel Grot</option>
                <option>Slave Grot</option>
              </select>
              <span className="text-xs font-normal text-muted">
                Ork and Rebel Grot sell for 2D3 × 10 Teef. Slave Grot sells for D3 × 10 Teef.
              </span>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Scrap tokens to plan
              <input
                className="input-base"
                type="number"
                min={1}
                max={200}
                value={scrapCount}
                onChange={(event) =>
                  setScrapCount(
                    Math.max(1, Math.min(200, Math.floor(Number(event.target.value)) || 1))
                  )
                }
              />
              <span className="text-xs font-normal text-muted">
                Tokens are lost when their carrier goes Out of Action and never persist between
                battles.
              </span>
            </label>
          </div>
        </Card>
      )}
      <p className="text-xs text-muted">
        Source and community updates are at{' '}
        <a className="text-accent underline" href={SITE} target="_blank" rel="noreferrer">
          gorkamorka.co.uk
        </a>
        . This is a fan-made supplement. Check the linked PDF at the table for the complete wording.
      </p>
    </section>
  );
}

export default GorkGuide;
