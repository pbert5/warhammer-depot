import { ArrowRight, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Link, useNavigate } from '@/lib/navigation';
import { guides } from './gang-guide-data';
import { goliathFighters } from './goliath-fighters';
import { Glyph } from './glyph';
import { Picture } from './photos';

const guidePath = (slug: string) => '/necromunda/reference?guide=' + slug;
const entries = [
  ...guides.map((guide) => ({
    house: guide.house,
    slug: guide.slug,
    terms: [
      guide.book,
      ...guide.lists.map((list) => list.name),
      ...guide.topics.map((topic) => topic.title),
      ...guide.fighters.map((fighter) => fighter.name)
    ]
  })),
  {
    house: 'House Goliath',
    slug: 'goliath',
    terms: [
      'The House of Chains',
      'Furnace Brutes',
      'Unborn',
      ...goliathFighters.map((f) => f.name)
    ]
  }
].sort((a, b) => a.house.localeCompare(b.house));
const groups = [
  { title: 'Clan Houses', entries: entries.filter((entry) => entry.house.startsWith('House ')) },
  { title: 'Other gangs', entries: entries.filter((entry) => !entry.house.startsWith('House ')) }
];

export function GuideSwitcher({ current = '' }: { current?: string }) {
  const navigate = useNavigate();
  return (
    <label className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-bold text-foreground">
      {current ? 'Switch guide' : 'Browse a house or gang'}
      <select
        className="input-base min-h-11 min-w-0 flex-1 text-sm sm:max-w-72"
        value={current}
        onChange={(event) => navigate(guidePath(event.target.value))}
      >
        <option disabled value="">
          Choose a guide…
        </option>
        {groups.map((group) => (
          <optgroup label={group.title} key={group.title}>
            {group.entries.map(({ house, slug }) => (
              <option key={slug} value={slug}>
                {house}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function GuideDirectory({ start }: { start?: (house: string) => void }) {
  const [params, setParams] = useSearchParams();
  const search = params.get('gangSearch') ?? '';
  const needle = search.trim().toLowerCase();
  const matches = groups.map((group) => ({
    ...group,
    entries: group.entries.filter(({ house, terms }) =>
      [house, ...terms].some((term) => term.toLowerCase().includes(needle))
    )
  }));
  return (
    <section aria-label="N26 gang guides" className="surface-card grid min-w-0 gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="type-label text-accent">N26 · Gang guides</p>
          <h2 className="text-xl font-bold text-foreground">Choose a house or gang</h2>
        </div>
        <input
          type="search"
          aria-label="Find a gang guide"
          placeholder="House, gang, variant or fighter"
          className="input-base min-h-11 min-w-0 text-sm sm:max-w-72"
          value={search}
          onChange={(event) => {
            const next = new URLSearchParams(params);
            if (event.target.value) next.set('gangSearch', event.target.value);
            else next.delete('gangSearch');
            setParams(next, { replace: true, preventScrollReset: true });
          }}
        />
      </div>
      {matches.map(
        (group) =>
          group.entries.length > 0 && (
            <div className="grid gap-1.5" key={group.title}>
              <h3 className="type-label text-muted">{group.title}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {group.entries.map(({ slug, house }) => (
                  <div key={slug} className="grid min-w-0 rounded-md border border-border-subtle">
                    <Link
                      to={guidePath(slug)}
                      aria-label={house + (slug === 'goliath' ? ' · The House of Chains' : '')}
                      className="focus-ring-primary group relative isolate flex min-h-20 min-w-0 items-end justify-between gap-1 overflow-hidden rounded-md bg-stone-950 [color-scheme:dark] p-2 text-left text-sm font-bold leading-tight text-white hover:ring-2 hover:ring-amber-400"
                    >
                      <Picture name={house} size="banner" interactive={false} />
                      <span className="absolute inset-0 bg-linear-to-t from-black via-black/60 to-black/5" />
                      <span className="relative">
                        <Glyph kind="gang" name={house} /> {house}
                      </span>
                      <ArrowRight aria-hidden className="relative shrink-0" size={16} />
                    </Link>
                    {start && (
                      <button
                        type="button"
                        className="focus-ring-primary flex min-h-11 items-center justify-center gap-1 text-xs font-semibold text-accent hover:underline"
                        aria-label={'Start a gang with ' + house}
                        onClick={() => start(house)}
                      >
                        <Plus aria-hidden size={14} /> Start gang
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
      )}
      {matches.every((group) => !group.entries.length) && (
        <p role="status" className="text-sm text-muted">
          No matching guide. Try another name.
        </p>
      )}
      {start && (
        <button
          className="focus-ring-primary flex min-h-11 items-center justify-center gap-1 rounded-sm border border-dashed border-border-strong text-sm font-bold text-accent"
          type="button"
          onClick={() => start('custom')}
        >
          <Plus size={14} /> Custom gang
        </button>
      )}
    </section>
  );
}
