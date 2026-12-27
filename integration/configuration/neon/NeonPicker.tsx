import { useId, useState } from 'react';
import {
  neonArt,
  neonModels,
  neonTracks,
  type NeonKey,
  type NeonValues
} from './neon-catalogue';
import './neon-picker.css';

const layers = [
  { key: 'neonCat', group: 'cat', label: 'Flying cat' },
  { key: 'neonBalloon', group: 'balloon', label: 'Balloon' },
  { key: 'neonSky', group: 'sky', label: 'Starry sky' },
  { key: 'neonBackground', group: 'background', label: 'Background' },
  { key: 'neonWinky', group: 'winky', label: 'Winky' },
  { key: 'neonMisc', group: 'misc', label: 'Extra art' },
  { key: 'neonModel', group: 'model', label: '3D model' }
] as const;

type Layer = (typeof layers)[number];
type Art = (typeof neonArt)[number];
type Asset = Art | (typeof neonModels)[number];
const pageSize = 40;

const assetsFor = (layer: Layer): readonly Asset[] =>
  layer.group === 'model'
    ? neonModels
    : neonArt.filter((art) => art.group === layer.group).sort((first, second) =>
      Number(Boolean(second.featured)) - Number(Boolean(first.featured)) ||
      first.name.localeCompare(second.name)
    );

const library = new Map(layers.map((layer) => [layer.key, assetsFor(layer)]));

function assetName(asset: Asset) {
  if ('format' in asset) return `${asset.name} (${asset.format.toUpperCase()})`;
  return asset.name;
}

function stillFor(art: Art) {
  if (!art.animated) return art;
  const [, version] = art.id.match(/--([0-9]+)$/) ?? [];
  const originalId = version ? art.id.slice(0, -version.length - 2) : art.id;
  const stillId = originalId.replace(/--gif$/, '--short');
  if (stillId === originalId) return;
  const id = version ? `${stillId}--${version}` : stillId;
  return neonArt.find((candidate) => candidate.id === id && !candidate.animated);
}

export function NeonPicker({
  values,
  onChange
}: {
  values: NeonValues;
  onChange: (key: NeonKey, value: string) => void;
}) {
  const editorId = useId();
  const [layer, setLayer] = useState<Layer>(layers[0]);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [animatedPreview, setAnimatedPreview] = useState(false);
  const options = library.get(layer.key) ?? [];
  const selected = options.find((asset) => asset.id === values[layer.key]);
  const art = selected && 'animated' in selected ? selected : undefined;
  const preview = art && (animatedPreview ? art : stillFor(art));
  const terms = query.trim().toLowerCase().split(/\s+/);
  const results = options.filter((asset) => {
    const keywords = 'animated' in asset
      ? `${asset.character} ${asset.animated ? 'animated gif' : 'still png'}`
      : asset.format;
    const searchable = `${assetName(asset)} ${asset.id} ${keywords}`.toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
  const start = page * pageSize;
  const pageAssets = results.slice(start, start + pageSize);
  const keepSelection = selected && !pageAssets.some((asset) => asset.id === selected.id);

  function editLayer(next: Layer) {
    if (layer.key === next.key) return;
    setLayer(next);
    setQuery('');
    setPage(0);
    setAnimatedPreview(false);
  }

  return (
    <section className="neon-picker" aria-label="Nyan scene">
      <div className="neon-picker__layers" role="group" aria-label="Scene layers">
        {layers.map((item) => {
          const selection = library.get(item.key)?.find((asset) => asset.id === values[item.key]);
          const selectionId = `${editorId}-${item.key}`;
          return (
            <button
              type="button"
              key={item.key}
              aria-controls={editorId}
              aria-pressed={layer.key === item.key}
              aria-label={item.label}
              aria-describedby={selectionId}
              onClick={() => editLayer(item)}
            >
              <span>{item.label}</span>
              <small id={selectionId} title={selection?.name}>{selection?.name ?? 'None'}</small>
            </button>
          );
        })}
      </div>
      <div id={editorId} className="neon-picker__editor" role="group" aria-label={layer.label}>
        <label className="neon-picker__field">
          <span>Search {layer.label.toLowerCase()}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setPage(0);
              setQuery(event.target.value);
            }}
          />
        </label>
        <label className="neon-picker__field">
          <span>{layer.label} asset</span>
          <select
            value={selected?.id ?? 'none'}
            onChange={(event) => {
              setAnimatedPreview(false);
              onChange(layer.key, event.target.value);
            }}
          >
            <option value="none">None</option>
            {keepSelection && <option value={selected.id}>{assetName(selected)}</option>}
            {pageAssets.map((asset) => (
              <option key={asset.id} value={asset.id}>{assetName(asset)}</option>
            ))}
          </select>
        </label>
        {results.length === 0 && <small role="status">No matching assets</small>}
        {results.length > pageSize && (
          <div className="neon-picker__paging">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <small role="status">{start + 1}–{start + pageAssets.length} of {results.length}</small>
            <button
              type="button"
              disabled={start + pageSize >= results.length}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        )}
        {art && (
          <div className="neon-picker__preview">
            {preview && (
              <img
                src={preview.path}
                width={preview.width}
                height={preview.height}
                alt={preview.name}
                loading="lazy"
                decoding="async"
              />
            )}
            {art.animated && (
              <button type="button" onClick={() => setAnimatedPreview(!animatedPreview)}>
                {animatedPreview ? 'Stop animation' : 'Preview animation'}
              </button>
            )}
          </div>
        )}
      </div>
      <label className="neon-picker__field">
        <span>Soundtrack</span>
        <select
          value={values.neonTrack}
          onChange={(event) => onChange('neonTrack', event.target.value)}
        >
          <option value="none">Use uploaded recording</option>
          {neonTracks.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <div className="neon-picker__sound">
        <label className="neon-picker__field">
          <span>Music playback</span>
          <select
            value={values.neonMusic}
            onChange={(event) => onChange('neonMusic', event.target.value)}
          >
            <option value="off">Off</option>
            <option value="with-cat">During crossings</option>
            <option value="always">Always</option>
          </select>
        </label>
        <label className="neon-picker__field">
          <span>Effect intensity</span>
          <select
            value={values.neonIntensity}
            onChange={(event) => onChange('neonIntensity', event.target.value)}
          >
            <option value="light">Light</option>
            <option value="vivid">Vivid</option>
            <option value="max">Maximum</option>
          </select>
        </label>
      </div>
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
