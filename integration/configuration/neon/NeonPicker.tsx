import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Music2, X } from 'lucide-react';
import { spriteIdentity } from '../messages/sprite-identity';
import { neonChoices, neonLaunchRanges } from '../schema';
import {
  hasBackdrop,
  neonArt,
  neonArtPreview,
  neonFonts,
  neonModels,
  neonPool,
  neonTracks,
  type NeonKey,
  type NeonValues
} from './neon-catalogue';
import './neon-picker.css';

const layers = [
  { key: 'neonCatPool', group: 'cat', label: 'Flying cat' },
  { key: 'neonBalloonPool', group: 'balloon', label: 'Balloon' },
  { key: 'neonSkyPool', group: 'sky', label: 'Starry sky' },
  { key: 'neonBackgroundPool', group: 'background', label: 'Background' },
  { key: 'neonWinkyPool', group: 'winky', label: 'Winky' },
  { key: 'neonMiscPool', group: 'misc', label: 'Extra art' },
  { key: 'neonModelPool', group: 'model', label: '3D model' },
  { key: 'neonFontPool', group: 'font', label: 'Fonts' },
  { key: 'neonTrack', group: 'track', label: 'Soundtrack' }
] as const;

type Layer = (typeof layers)[number];
type Asset = (typeof neonArt)[number] | (typeof neonModels)[number] |
  (typeof neonTracks)[number] | (typeof neonFonts)[number];
const pageSize = 24;
const maximumPoolSize = 1000;

function assetsFor(layer: Layer): readonly Asset[] {
  if (layer.group === 'model') return neonModels;
  if (layer.group === 'font') return neonFonts;
  if (layer.group === 'track') return neonTracks;
  return neonArt.filter((art) => art.group === layer.group).sort((first, second) =>
    Number(Boolean(second.featured)) - Number(Boolean(first.featured)) ||
    first.name.localeCompare(second.name)
  );
}

const library = new Map(layers.map((layer) => [layer.key, assetsFor(layer)]));

function assetKind(asset: Asset) {
  if ('format' in asset) return asset.format.toUpperCase();
  if ('animated' in asset) return asset.animated ? 'Animated GIF' : 'PNG';
  if ('family' in asset) return 'Font';
  return 'Song';
}

function thumbnail(asset: Asset) {
  if ('format' in asset) {
    return asset.path.replace('/neon-models/', '/neon-art/previews/models/') + '.webp';
  }
  if ('animated' in asset) {
    return neonArtPreview(asset);
  }
}

function Gallery({
  layer,
  initialIds,
  opener,
  close,
  choose
}: {
  layer: Layer;
  initialIds: readonly string[];
  opener: HTMLButtonElement;
  close: () => void;
  choose: (ids: readonly string[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const resultsScroller = useRef<HTMLDivElement>(null);
  const headingId = useId();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [family, setFamily] = useState<{ id: string; page: number }>();
  const [onlyEnabled, setOnlyEnabled] = useState(false);
  const [showBackgrounds, setShowBackgrounds] = useState(false);
  const [selectedIds, setSelectedIds] = useState(initialIds);
  const single = layer.group === 'track';
  const selected = new Set(selectedIds);
  const initialSelection = new Set(initialIds);
  const assets = library.get(layer.key) ?? [];
  const canFilterBackgrounds = assets.some((asset) => 'group' in asset && hasBackdrop(asset));
  const terms = query.trim().toLowerCase().split(/\s+/);
  const searching = Boolean(terms[0]);
  const matches = assets.filter((asset) => {
    if (onlyEnabled && !selected.has(asset.id)) return false;
    if (!showBackgrounds && !selected.has(asset.id) && 'group' in asset && hasBackdrop(asset)) return false;
    if (!searching) return true;
    const detail = 'character' in asset ? asset.character : 'family' in asset ? asset.family : '';
    const words = `${asset.name} ${asset.id} ${assetKind(asset)} ${detail}`.toLowerCase();
    return terms.every((term) => words.includes(term));
  });
  const ordered = !searching && !onlyEnabled && initialSelection.size > 0
    ? [...matches.filter((asset) => initialSelection.has(asset.id)),
      ...matches.filter((asset) => !initialSelection.has(asset.id))]
    : matches;
  // Keep selections at asset granularity. A search or "enabled only" always
  // exposes the actual files, including stills and saved alternate costumes.
  const grouped = ['cat', 'balloon', 'winky', 'misc', 'model'].includes(layer.group);
  const families = new Map<string, Asset[]>();
  if (grouped && !searching && !onlyEnabled) {
    for (const asset of ordered) {
      const id = spriteIdentity(asset.id);
      const versions = families.get(id);
      if (versions) versions.push(asset);
      else families.set(id, [asset]);
    }
  }
  const results = family ? families.get(family.id) ?? []
    : families.size ? [...families.values()].map(([first]) => first) : ordered;
  const activePage = Math.min(page, Math.max(0, Math.ceil(results.length / pageSize) - 1));
  const start = activePage * pageSize;
  const visible = results.slice(start, start + pageSize);
  const heading = `Choose ${layer.group === 'model' ? layer.label : layer.label.toLowerCase()}`;
  const atCapacity = selectedIds.length >= maximumPoolSize;

  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    search.current?.focus({ preventScroll: true });
    return () => {
      element.close();
      opener.focus({ preventScroll: true });
    };
  }, [opener]);

  useLayoutEffect(() => {
    if (resultsScroller.current) resultsScroller.current.scrollTop = 0;
  }, [activePage, onlyEnabled, showBackgrounds, query, family]);

  function toggle(id: string) {
    if (single) {
      choose([id]);
      return;
    }
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      return current.length < maximumPoolSize ? [...current, id] : current;
    });
  }

  return (
    <dialog
      className="neon-picker-menu"
      ref={dialog}
      aria-labelledby={headingId}
      data-puppy-original=""
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className="neon-picker-menu__body">
        <div className="neon-picker-menu__heading">
          <button type="button" onClick={close}><ArrowLeft size={16} aria-hidden="true" />Back</button>
          <h2 id={headingId}>{heading}</h2>
        </div>
        <label className="neon-picker-menu__search">
          <span>Search {layer.label.toLowerCase()}</span>
          <input
            ref={search}
            type="search"
            value={query}
            onChange={(event) => {
              setPage(0);
              setFamily(undefined);
              setQuery(event.target.value);
            }}
          />
        </label>
        <div className="neon-picker-menu__filters">
          {!single && (
            <label>
              <input
                type="checkbox"
                checked={onlyEnabled}
                onChange={(event) => {
                  setFamily(undefined);
                  setOnlyEnabled(event.target.checked);
                  setPage(0);
                }}
              />
              Show enabled only
            </label>
          )}
          {canFilterBackgrounds && (
            <label>
              <input
                type="checkbox"
                checked={showBackgrounds}
                onChange={(event) => {
                  setShowBackgrounds(event.target.checked);
                  setPage(0);
                }}
              />
              Show backgrounds
            </label>
          )}
          <button
            type="button"
            aria-pressed={single ? selectedIds.length === 0 : undefined}
            disabled={!single && selectedIds.length === 0}
            onClick={() => single ? choose([]) : setSelectedIds([])}
          >
            {single ? 'Use uploaded recording' : 'Clear selection'}
          </button>
        </div>
        {family && (
          <button type="button" onClick={() => { setPage(family.page); setFamily(undefined); }}>
            Show all sprites
          </button>
        )}
        <div className="neon-picker-menu__results" ref={resultsScroller}>
          {!!families.size && !family && <small>Animated and still versions of a sprite share its tap messages.</small>}
          {visible.length === 0 ? (
            <p role="status">{onlyEnabled && !selected.size && !searching ? 'No enabled assets' : 'No matching assets'}</p>
          ) : (
            <div className="neon-picker-menu__cards">
              {visible.map((asset) => {
                const src = thumbnail(asset);
                const enabled = selected.has(asset.id);
                const formatId = `${headingId}-${asset.id}`;
                const id = spriteIdentity(asset.id);
                const versions = families.get(id);
                const card = (
                  <button
                    className="neon-picker-menu__asset"
                    type="button"
                    key={asset.id}
                    aria-label={asset.name}
                    aria-describedby={formatId}
                    aria-pressed={enabled}
                    disabled={!single && atCapacity && !enabled}
                    data-neon-asset-id={asset.id}
                    onClick={() => toggle(asset.id)}
                  >
                    <span className="neon-picker-menu__thumb" aria-hidden="true">
                      {src && <img src={src} alt="" loading="lazy" decoding="async" />}
                      {'cssFamily' in asset && (
                        <span className="neon-picker-menu__font" style={{ fontFamily: asset.cssFamily }}>
                          Aa Nyan
                        </span>
                      )}
                      {single && <Music2 size={24} />}
                      {enabled && <Check className="neon-picker-menu__check" size={18} />}
                    </span>
                    <span className="neon-picker-menu__name">{asset.name}</span>
                    <small id={formatId}>{assetKind(asset)}</small>
                  </button>
                );
                if (family || !versions || versions.length === 1) return card;
                const count = versions.filter((version) => selected.has(version.id)).length;
                return (
                  <div className="neon-picker-menu__family" key={id}>
                    {card}
                    <button type="button" aria-label={`Show ${versions.length} versions of ${asset.name}`}
                      onClick={() => { setFamily({ id, page: activePage }); setPage(0); }}>
                      {versions.length} versions{count ? ` · ${count} on` : ''}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {results.length > pageSize && (
          <div className="neon-picker-menu__paging">
            <button type="button" disabled={activePage === 0} onClick={() => setPage(activePage - 1)}>
              Previous
            </button>
            <small role="status">{start + 1}–{start + visible.length} of {results.length}</small>
            <button
              type="button"
              disabled={start + pageSize >= results.length}
              onClick={() => setPage(activePage + 1)}
            >
              Next
            </button>
          </div>
        )}
        {!single && (
          <div className="neon-picker-menu__actions">
            <small role="status">
              {selectedIds.length} enabled{atCapacity ? ' · Limit reached' : ''}
            </small>
            <button type="button" onClick={() => choose(selectedIds)}>Done</button>
          </div>
        )}
      </div>
    </dialog>
  );
}

const playbackChoices = [
  ['off', 'Off'], ['with-cat', 'During crossings'], ['always', 'Always']
] as const;
const intensityChoices = [
  ['light', 'Light'], ['vivid', 'Vivid'], ['max', 'Maximum']
] as const;
const backgroundSpeedChoices = neonChoices.neonBackgroundSpeed.map((speed) => [speed, speed + '×'] as const);
const flightControls = [
  { key: 'neonLaunchLimit', label: 'Max on screen', unit: '' },
  { key: 'neonRoamerCount', label: 'Roamers on screen', unit: '' },
  { key: 'neonCatSize', label: 'Average cat size', unit: ' px' },
  { key: 'neonCatSizeSD', label: 'Size standard deviation (SD)', unit: ' px' }
] as const;
const launchControls = [
  { key: 'neonLaunchInterval', label: 'Cat launch interval', unit: 's' },
  { key: 'neonLaunchChance', label: 'Cat launch chance', unit: '%' },
  { key: 'neonLaunchJitter', label: 'Cat launch jitter', unit: '%' },
  { key: 'neonLaunchBatch', label: 'Cats per launch', unit: '' },
  { key: 'neonBannerChance', label: 'Banner chance', unit: '%' }
] as const;
const borderChoices = [['none', 'No borders'], ['hard', 'Hard borders'], ['hot', 'Hot potato']] as const;
const borderTimer = { key: 'neonBorderSeconds', label: 'Release borders after', unit: 's' } as const;
// Use thousandths near zero, then hundredths, tenths and whole percentages.
// Only the thumb position uses these indices. Profiles always store percentages.
const dampingStops = [
  ...Array.from({ length: 100 }, (_, i) => i / 1000),
  ...[100, 10, 1].flatMap((scale) => Array.from({ length: 90 }, (_, i) => (10 + i) / scale)),
  100
];

const soupControl = { key: 'neonSoup', label: 'Soup', unit: '%' } as const;
const dampingControl = { key: 'neonYeetDamping', label: 'Yeet damping', unit: '%' } as const;
const scrollControl = { key: 'neonScrollPercent', label: 'Follow page scroll', unit: '%' } as const;
const propLimit = { key: 'neonPropLimit', label: 'Max floating props', unit: '' } as const;
type Slider = (typeof flightControls)[number] | (typeof launchControls)[number] | typeof propLimit | typeof scrollControl | typeof soupControl | typeof dampingControl | typeof borderTimer;
const shuffleControls = [
  ['neonBackgroundShuffle', 'Shuffle backgrounds on reload'],
  ['neonSkyShuffle', 'Shuffle skies on reload'],
  ['neonFontShuffle', 'Shuffle fonts on reload']
] as const;

function layerIds(values: NeonValues, layer: Layer) {
  return layer.group === 'track'
    ? values.neonTrack === 'none' ? [] : [values.neonTrack]
    : neonPool(values, layer.key);
}

function ButtonChoices({
  label,
  choices,
  current,
  choose
}: {
  label: string;
  choices: readonly (readonly [string, string])[];
  current: string;
  choose: (value: string) => void;
}) {
  return (
    <div className="neon-picker__choice" role="group" aria-label={label}>
      <span>{label}</span>
      <div>
        {choices.map(([value, name]) => (
          <button key={value} type="button" aria-pressed={current === value} onClick={() => choose(value)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function NeonPicker({
  values,
  onChange,
  backdropOnly = false
}: {
  values: NeonValues;
  backdropOnly?: boolean;
  onChange: (key: NeonKey, value: string) => void;
}) {
  const pickerId = useId();
  const launchHelpId = `${pickerId}-launch-help`;
  const [active, setActive] = useState<{ layer: Layer; opener: HTMLButtonElement }>();

  function renderSlider({ key, label, unit }: Slider) {
    const value = values[key];
    const inputId = `${pickerId}-${key}`;
    const [min, max] = neonLaunchRanges[key];
    const damping = key === 'neonYeetDamping';
    const position = damping ? dampingStops.findIndex((stop) => stop >= Number(value)) : value;
    const off = (key === 'neonLaunchInterval' || key === 'neonBorderSeconds') && value === '0';
    const valueText = off ? 'Off' : unit === 's' ? `${value} seconds`
      : unit === '%' ? `${value} percent` : unit === ' px' ? `${value} pixels` : value;
    return (
      <div className="neon-picker__slider" key={key}>
        <label htmlFor={inputId}>{label}</label>
        <output htmlFor={inputId} aria-hidden="true">{off ? 'Off' : value + unit}</output>
        <input
          id={inputId}
          type="range"
          min={min}
          max={damping ? dampingStops.length - 1 : max}
          step={1}
          value={position}
          aria-valuetext={valueText}
          aria-describedby={key === 'neonScrollPercent' || damping || key === 'neonSoup' ? `${inputId}-help`
            : key === 'neonLaunchInterval' || key === 'neonLaunchChance' ? launchHelpId : undefined}
          onChange={(event) => onChange(key, damping
            ? String(dampingStops[event.target.valueAsNumber]) : event.target.value)}
        />
        {key === 'neonSoup' && (
          <small id={`${inputId}-help`}>More soup slows cruising, softens swipes and lowers top speed. Cats accelerate more slowly and coast longer.</small>
        )}
        {key === 'neonYeetDamping' && (
          <small id={`${inputId}-help`}>100% is normal. Steps get finer near 0%, where throws keep their speed. Catch and gently drop a cat to stop it.</small>
        )}
        {key === 'neonScrollPercent' && (
          <small id={`${inputId}-help`}>0% ignores scrolling. 100% follows the page. 200% moves twice as far.</small>
        )}
      </div>
    );
  }

  function renderLayers(...groups: Layer['group'][]) {
    return (
      <div className="neon-picker__layers">
        {layers.filter((layer) => groups.includes(layer.group)).map((layer) => {
          const ids = layerIds(values, layer);
          const groupAssets = library.get(layer.key) ?? [];
          const chips = ids.slice(0, 3).flatMap((id) => {
            const asset = groupAssets.find((item) => item.id === id);
            return asset ? [asset] : [];
          });
          const empty = layer.group === 'track' ? 'Use uploaded recording'
            : layer.group === 'font' ? 'Default font' : 'None';
          const summary = ids.length > 1 ? `${ids.length} enabled` : chips[0]?.name ?? empty;
          const src = chips.length ? thumbnail(chips[0]) : undefined;
          const summaryId = `${pickerId}-${layer.key}`;
          const openerId = `${summaryId}-open`;
          return (
            <div className="neon-picker__layer" key={layer.key}>
              <button
                id={openerId}
                className="neon-picker__opener"
                type="button"
                aria-haspopup="dialog"
                aria-label={layer.label}
                aria-describedby={summaryId}
                onClick={(event) => setActive({ layer, opener: event.currentTarget })}
              >
                <span className="neon-picker__preview" aria-hidden="true">
                  {src ? <img src={src} alt="" /> : layer.group === 'track' ? <Music2 size={18} />
                    : layer.group === 'font' ? 'Aa' : '+'}
                </span>
                <span className="neon-picker__label">
                  <strong>{layer.label}</strong>
                  <small id={summaryId}>{summary}</small>
                </span>
                <ChevronRight size={17} aria-hidden="true" />
              </button>
              {layer.group !== 'track' && chips.length > 0 && (
                <ul className="neon-picker__chips" aria-label={`${layer.label} enabled`}>
                  {chips.map((asset) => (
                    <li key={asset.id}>
                      <button
                        type="button"
                        aria-label={`Remove ${asset.name}`}
                        title={`Remove ${asset.name}`}
                        onClick={() => {
                          document.getElementById(openerId)?.focus({ preventScroll: true });
                          onChange(layer.key, JSON.stringify(ids.filter((id) => id !== asset.id)));
                        }}
                      >
                        {ids.length > 1 && <span>{asset.name}</span>}
                        <X size={15} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                  {ids.length > chips.length && <li>+{ids.length - chips.length} more</li>}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <section className="neon-picker" aria-label="Nyan scene">
      {active && (
        <Gallery
          layer={active.layer}
          opener={active.opener}
          initialIds={layerIds(values, active.layer)}
          close={() => setActive(undefined)}
          choose={(ids) => {
            onChange(active.layer.key, active.layer.group === 'track' ? ids[0] ?? 'none' : JSON.stringify(ids));
            setActive(undefined);
          }}
        />
      )}
      {!backdropOnly && (
        <>
          <section aria-label="Flying cats">
            <h3>Flying cats</h3>
            {renderLayers('cat')}
            <p>Max on screen includes Roamers, scheduled cats and all floating props. Tap a sprite for a banner. Hold to grab it, drag to move it or flick to throw it.</p>
            <div className="neon-picker__launch">
              {flightControls.map(renderSlider)}
            </div>
            <small>Size is measured across the artwork. Set SD to 0 for uniform widths.</small>
            {renderSlider(soupControl)}
            <div className="neon-picker__shuffles">
              <label>
                <input type="checkbox" checked={values.neonLimitBoost === 'true'}
                  onChange={(event) => onChange('neonLimitBoost', String(event.target.checked))} />
                Limit boosts from bigger cats
              </label>
              <small>A heavier cat can only push a lighter cat up to its own incoming speed.</small>
            </div>
            {renderSlider(dampingControl)}
            <ButtonChoices
              label="Screen borders"
              choices={borderChoices}
              current={values.neonBorders}
              choose={(value) => onChange('neonBorders', value)}
            />
            {values.neonBorders === 'none' && <small>Cats can fly off any edge, even at 0% damping.</small>}
            {values.neonBorders === 'hard' && (
              <small>Thrown cats and the cats they hit bounce until the timer ends. Other cats can wander off.</small>
            )}
            {values.neonBorders === 'hot' && (
              <small>Matching cats merge on impact if either is glowing, even while you drag one. If both are cool, they get dizzy instead. Glowing cats split on every second wall bounce. Both halves stay hot and can pass the potato independently. Heavier cats need more hits on smaller cats to cool off. Less heat means a softer bounce.</small>
            )}
            {values.neonBorders !== 'none' && (
              <>
                {renderSlider(borderTimer)}
                <small>Off means no time limit. When time runs out, cats can leave through any edge.</small>
              </>
            )}
            <div className="neon-picker__shuffles">
              <label>
                <input type="checkbox" checked={values.neonHitImmunity === 'true'}
                  onChange={(event) => onChange('neonHitImmunity', String(event.target.checked))} />
                Collision immunity during throws
              </label>
              <small>Leave off so every cat can take another hit during a chain.</small>
            </div>
            {renderSlider(scrollControl)}
          </section>
          <section aria-label="Scheduled launches">
            <h3>Scheduled launches</h3>
            <p id={launchHelpId}>
              Banner chance controls scheduled flights only. Up to two can carry a banner at once.
              Roamers return from the edge using the same interval, jitter and batch size.
              Set the interval to 0 to stop launches and returns.
            </p>
            <div className="neon-picker__launch">
              {launchControls.map(renderSlider)}
            </div>
          </section>
          <section aria-label="Floating props">
            <h3>Floating props</h3>
            {renderLayers('balloon', 'winky', 'misc', 'model')}
            <p>Balloons, Winky, extra art and models take turns sharing these spots.</p>
            {renderSlider(propLimit)}
          </section>
        </>
      )}
      <section aria-label="Backdrop and fonts">
        <h3>Backdrop &amp; fonts</h3>
        {renderLayers('sky', 'background', 'font')}
        <ButtonChoices
          label="Background drift speed"
          choices={backgroundSpeedChoices}
          current={values.neonBackgroundSpeed}
          choose={(value) => onChange('neonBackgroundSpeed', value)}
        />
        <div className="neon-picker__shuffles" role="group" aria-label="Randomize on reload">
          {shuffleControls.map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={values[key] === 'true'}
                onChange={(event) => onChange(key, String(event.target.checked))}
              />
              {label}
            </label>
          ))}
        </div>
      </section>
      {!backdropOnly && (
        <section aria-label="Sound">
          <h3>Sound</h3>
          {renderLayers('track')}
          <ButtonChoices
            label="Music playback"
            choices={playbackChoices}
            current={values.neonMusic}
            choose={(value) => onChange('neonMusic', value)}
          />
        </section>
      )}
      <ButtonChoices
        label="Effect intensity"
        choices={intensityChoices}
        current={values.neonIntensity}
        choose={(value) => onChange('neonIntensity', value)}
      />
      <small className="neon-picker__credits">
        Art by Chris Torres ·{' '}
        <a href="https://www.nyan.cat" target="_blank" rel="noreferrer">www.nyan.cat</a>
        {' · '}
        <a href="https://nyancatcollection.com/" target="_blank" rel="noreferrer">
          Gallery and downloads
        </a>
        {' · '}
        <a href="https://nyancatcollection.com/guide" target="_blank" rel="noreferrer">Guide</a>
        {' · '}
        <a href="/neon-models/neon-artwork.tar.gz" download>Download artwork pack</a>
        {' · '}
        <a href="https://aidn.jp/about/" target="_blank" rel="noreferrer">Music by daniwell</a>
      </small>
    </section>
  );
}
